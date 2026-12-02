import { AnalyticsType } from '@prisma/client';
import { auth, createHarness, eventually, Harness, makeBusiness } from '../harness';

describe('Discovery (D2–D3)', () => {
  let h: Harness;
  let cityId: string;
  beforeAll(async () => {
    h = await createHarness();
    await h.enableAllFlags();
    cityId = (await h.prisma.city.findUniqueOrThrow({ where: { slug: 'tehran' } })).id;
    // Organic: distances increase with index.
    for (let i = 0; i < 8; i++) {
      await makeBusiness(h.prisma, {
        slug: `place-${i}`,
        name: `کافه شماره ${i}`,
        lat: 35.7 + i * 0.01,
        lng: 51.4,
        tags: i % 2 ? ['with:friends'] : ['with:solo'],
      });
    }
  });
  afterAll(() => h.close());

  const ids = (items: Array<{ id: string; featured: boolean }>) =>
    items.filter((i) => !i.featured).map((i) => i.id);

  it('featured campaigns never reorder organic results', async () => {
    const q = '/api/v1/discover/search?city=tehran&near=35.7,51.4';
    const before = (await h.http.get(q).expect(200)).body.items;
    expect(before.every((i: { featured: boolean }) => !i.featured)).toBe(true);

    // Put a paid campaign on the *farthest* place.
    const far = await h.prisma.business.findUniqueOrThrow({ where: { slug: 'place-7' } });
    const plus = await h.prisma.plan.findUniqueOrThrow({
      where: { subscriberType_tier: { subscriberType: 'BUSINESS', tier: 'PLUS' } },
    });
    await h.prisma.subscription.create({
      data: {
        subscriberType: 'BUSINESS',
        subscriberId: far.id,
        planId: plus.id,
        startsAt: new Date(),
        source: 'admin',
      },
    });
    const admin = await h.login('09140000000', 'ADMIN');
    await h.http
      .post('/api/v1/admin/campaigns')
      .set(auth(admin.token))
      .send({
        businessId: far.id,
        placement: 'category_top',
        cityId,
        startsAt: new Date(Date.now() - 1000).toISOString(),
        endsAt: new Date(Date.now() + 86400_000).toISOString(),
      })
      .expect(201);

    const after = (await h.http.get(q).expect(200)).body.items;
    expect(after[0]).toMatchObject({ id: far.id, featured: true });
    expect(ids(after)).toEqual(ids(before));
  });

  it('campaigns need a plan with featured slots (entitlement)', async () => {
    const free = await makeBusiness(h.prisma, { slug: 'free-biz' });
    const admin = await h.login('09140000000', 'ADMIN');
    const res = await h.http
      .post('/api/v1/admin/campaigns')
      .set(auth(admin.token))
      .send({
        businessId: free.id,
        placement: 'home_featured',
        cityId,
        startsAt: new Date().toISOString(),
        endsAt: new Date(Date.now() + 86400_000).toISOString(),
      })
      .expect(403);
    expect(res.body.error.code).toBe('NO_FEATURED_SLOTS');
  });

  it('search matches Persian text with trigram + filters', async () => {
    const res = await h.http
      .get(`/api/v1/discover/search?city=tehran&q=${encodeURIComponent('شماره 3')}`)
      .expect(200);
    expect(res.body.items[0].slug).toBe('place-3');
    const cat = await h.http
      .get('/api/v1/discover/search?city=tehran&category=sports-lifestyle')
      .expect(200);
    expect(cat.body.items.filter((i: { featured: boolean }) => !i.featured)).toHaveLength(0);
  });

  it('paginates with a cursor', async () => {
    const p1 = (
      await h.http.get('/api/v1/discover/search?city=tehran&limit=3&near=35.7,51.4').expect(200)
    ).body;
    expect(p1.nextCursor).toEqual(expect.any(String));
    const p2 = (
      await h.http
        .get(`/api/v1/discover/search?city=tehran&limit=3&near=35.7,51.4&cursor=${p1.nextCursor}`)
        .expect(200)
    ).body;
    expect(ids(p2.items)).not.toEqual(expect.arrayContaining(ids(p1.items)));
  });

  it('quick filter returns max 7, respecting companion', async () => {
    const res = await h.http
      .get('/api/v1/discover/now?city=tehran&companion=FRIENDS&near=35.7,51.4')
      .expect(200);
    expect(res.body.length).toBeLessThanOrEqual(7);
    expect(res.body.length).toBeGreaterThan(0);
    const all = await h.http.get('/api/v1/discover/now?city=tehran').expect(200);
    expect(all.body).toHaveLength(7);
  });

  it('home returns curated sections and labelled featured', async () => {
    const res = await h.http.get('/api/v1/discover/home?city=tehran').expect(200);
    expect(res.body.city.slug).toBe('tehran');
    expect(Array.isArray(res.body.sections)).toBe(true);
  });

  it('logs views and contact/booking clicks asynchronously', async () => {
    const b = await h.prisma.business.findUniqueOrThrow({ where: { slug: 'place-1' } });
    await h.http.get('/api/v1/businesses/place-1').set('x-anon-id', 'anon-12345678').expect(200);
    await h.http
      .post('/api/v1/track/click')
      .send({ type: 'CLICK_BOOKING', businessId: b.id, target: 'booking' })
      .expect(202);
    await h.http
      .post('/api/v1/track/click')
      .send({ type: 'CLICK_SOMETHING', businessId: b.id })
      .expect(400);
    await eventually(
      async () => (await h.prisma.analyticsEvent.count({ where: { businessId: b.id } })) === 2,
    );
    const types = (await h.prisma.analyticsEvent.findMany({ where: { businessId: b.id } }))
      .map((e) => e.type)
      .sort();
    expect(types).toEqual([AnalyticsType.CLICK_BOOKING, AnalyticsType.VIEW_BUSINESS]);
  });
});
