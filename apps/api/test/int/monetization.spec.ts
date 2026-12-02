import { auth, createHarness, Harness, makeBusiness } from '../harness';

describe('Subscriptions & stats (G1–G2), reports (H1), admin', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createHarness();
    await h.enableAllFlags();
  });
  afterAll(() => h.close());

  it("changing a plan's entitlement in admin changes what a business sees, no deploy", async () => {
    const owner = await h.login('09161111111');
    const admin = await h.login('09160000000', 'ADMIN');
    const biz = await makeBusiness(h.prisma, { ownerPhone: '09161111111' });

    const basic = await h.http
      .get(`/api/v1/biz/${biz.id}/stats`)
      .set(auth(owner.token))
      .expect(200);
    expect(basic.body.level).toBe('basic');
    expect(basic.body.daily).toBeUndefined();

    const plans = await h.http.get('/api/v1/admin/plans').set(auth(admin.token)).expect(200);
    const free = plans.body.find(
      (p: { subscriberType: string; tier: string }) =>
        p.subscriberType === 'BUSINESS' && p.tier === 'FREE',
    );
    await h.http
      .patch(`/api/v1/admin/plans/${free.id}`)
      .set(auth(admin.token))
      .send({ entitlements: { 'biz.analytics': 'detailed' } })
      .expect(200);

    const detailed = await h.http
      .get(`/api/v1/biz/${biz.id}/stats`)
      .set(auth(owner.token))
      .expect(200);
    expect(detailed.body.level).toBe('detailed');
    expect(Array.isArray(detailed.body.daily)).toBe(true);
  });

  it('admin activates a subscription manually', async () => {
    const admin = await h.login('09160000000', 'ADMIN');
    const user = await h.login('09162222222');
    await h.http
      .post('/api/v1/admin/subscriptions')
      .set(auth(admin.token))
      .send({ subscriberType: 'USER', subscriberId: user.userId, tier: 'VIP', months: 12 })
      .expect(201);
    const me = await h.http.get('/api/v1/me/subscription').set(auth(user.token)).expect(200);
    expect(me.body.tier).toBe('VIP');
  });

  it('reports go to the admin queue', async () => {
    const admin = await h.login('09160000000', 'ADMIN');
    const user = await h.login('09163333333');
    const r = await h.http
      .post('/api/v1/reports')
      .set(auth(user.token))
      .send({ targetType: 'business', targetId: 'x', reason: 'اطلاعات غلطه' })
      .expect(201);
    const list = await h.http
      .get('/api/v1/admin/reports?status=OPEN')
      .set(auth(admin.token))
      .expect(200);
    expect(list.body.map((x: { id: string }) => x.id)).toContain(r.body.id);
    await h.http
      .patch(`/api/v1/admin/reports/${r.body.id}`)
      .set(auth(admin.token))
      .send({ status: 'RESOLVED' })
      .expect(200);
    const overview = await h.http.get('/api/v1/admin/overview').set(auth(admin.token)).expect(200);
    expect(overview.body).toMatchObject({ openReports: 0 });
  });

  it('profile: update, interests, username conflict, public profile', async () => {
    const a = await h.login('09164444444');
    const b = await h.login('09165555555');
    const city = await h.prisma.city.findUniqueOrThrow({ where: { slug: 'tehran' } });
    const shiraz = await h.prisma.city.findUniqueOrThrow({ where: { slug: 'shiraz' } });
    await h.http.patch('/api/v1/me').set(auth(a.token)).send({ cityId: shiraz.id }).expect(400);
    const me = await h.http
      .patch('/api/v1/me')
      .set(auth(a.token))
      .send({ name: 'آرش', username: 'Arash', cityId: city.id })
      .expect(200);
    expect(me.body).toMatchObject({ username: 'arash', onboarded: true, city: { slug: 'tehran' } });
    const conflict = await h.http
      .patch('/api/v1/me')
      .set(auth(b.token))
      .send({ username: 'arash' })
      .expect(409);
    expect(conflict.body.error.code).toBe('USERNAME_TAKEN');
    const interests = await h.http.get('/api/v1/interests').expect(200);
    const set = await h.http
      .put('/api/v1/me/interests')
      .set(auth(a.token))
      .send({ interestIds: interests.body.slice(0, 3).map((i: { id: string }) => i.id) })
      .expect(200);
    expect(set.body.interests).toHaveLength(3);
    const pub = await h.http.get('/api/v1/users/arash').expect(200);
    expect(pub.body).toMatchObject({ name: 'آرش', experiences: 0 });
    expect(pub.body.phone).toBeUndefined();
    await h.http.patch('/api/v1/me').set(auth(a.token)).send({ visibility: 'PRIVATE' }).expect(200);
    await h.http.get('/api/v1/users/arash').expect(404);
  });

  it('catalog only exposes enabled categories and cities', async () => {
    const cats = await h.http.get('/api/v1/categories').expect(200);
    expect(cats.body.map((c: { slug: string }) => c.slug)).toEqual([
      'food-dining',
      'events-social',
      'sports-lifestyle',
    ]);
    const cities = await h.http.get('/api/v1/cities').expect(200);
    expect(cities.body.map((c: { slug: string }) => c.slug)).toEqual(['tehran']);
  });
});
