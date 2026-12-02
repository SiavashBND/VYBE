import sharp from 'sharp';
import { auth, createHarness, Harness } from '../harness';

/** Acceptance C1–C4: an owner creates a full page with photos, services and an event; the event stays hidden until approved. */
describe('Supply side (C1–C4)', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createHarness();
    await h.enableAllFlags();
  });
  afterAll(() => h.close());

  it('full business onboarding flow', async () => {
    const owner = await h.login('09131111111');
    const admin = await h.login('09130000000', 'ADMIN');
    const city = await h.prisma.city.findUniqueOrThrow({ where: { slug: 'tehran' } });
    const cat = await h.prisma.category.findUniqueOrThrow({ where: { slug: 'food-dining' } });
    const area = await h.prisma.area.findFirstOrThrow({ where: { cityId: city.id } });

    // C1: create → PENDING, owner promoted, slug keeps Persian letters.
    const created = await h.http
      .post('/api/v1/biz')
      .set(auth(owner.token))
      .send({ name: 'کافه نارنج', categoryId: cat.id, cityId: city.id, areaId: area.id })
      .expect(201);
    const biz = created.body;
    expect(biz).toMatchObject({ status: 'PENDING', slug: 'کافه-نارنج' });
    expect((await h.prisma.user.findUniqueOrThrow({ where: { id: owner.userId } })).role).toBe(
      'BUSINESS_OWNER',
    );
    await h.http.get(`/api/v1/businesses/${encodeURIComponent(biz.slug)}`).expect(404);

    // Validation: bad opening hours.
    const bad = await h.http
      .patch(`/api/v1/biz/${biz.id}`)
      .set(auth(owner.token))
      .send({ openingHours: { sat: [['9am', '5pm']] } })
      .expect(400);
    expect(bad.body.error.code).toBe('INVALID_HOURS');
    await h.http
      .patch(`/api/v1/biz/${biz.id}`)
      .set(auth(owner.token))
      .send({
        openingHours: { sat: [['09:00', '23:00']] },
        bookingUrl: 'https://example.com/book',
        phone: '02122334455',
        priceLevel: 'MID',
        tags: ['with:friends'],
      })
      .expect(200);

    // Others can't edit.
    const stranger = await h.login('09132222222');
    await h.http
      .patch(`/api/v1/biz/${biz.id}`)
      .set(auth(stranger.token))
      .send({ name: 'hack' })
      .expect(403);

    // C2: signed upload → PUT → process (variants + blurhash), set as cover.
    const up = await h.http
      .post('/api/v1/media/uploads')
      .set(auth(owner.token))
      .send({ contentType: 'image/jpeg' })
      .expect(201);
    const jpg = await sharp({
      create: { width: 1600, height: 1000, channels: 3, background: '#FF5A5F' },
    })
      .jpeg()
      .toBuffer();
    const putPath = new URL(up.body.url).pathname + new URL(up.body.url).search;
    await h.http.put(putPath).set('content-type', 'image/jpeg').send(jpg).expect(204);
    // Tampered signature is refused.
    await h.http
      .put(putPath.replace(/sig=[0-9a-f]{4}/, 'sig=0000'))
      .set('content-type', 'image/jpeg')
      .send(jpg)
      .expect(403);
    const media = await h.http
      .post(`/api/v1/biz/${biz.id}/media`)
      .set(auth(owner.token))
      .send({ key: up.body.key, setAsCover: true })
      .expect(201);
    expect(media.body).toMatchObject({ width: 1600, height: 1000 });
    expect(media.body.blurhash).toEqual(expect.any(String));
    expect(Object.keys(media.body.variants)).toEqual(['320', '768', '1440']);
    // Can't attach someone else's upload.
    await h.http
      .post(`/api/v1/biz/${biz.id}/media`)
      .set(auth(owner.token))
      .send({ key: 'uploads/someone/x.jpg' })
      .expect(403);

    // C3: services + event (PENDING until approved).
    await h.http
      .post(`/api/v1/biz/${biz.id}/services`)
      .set(auth(owner.token))
      .send({ title: 'برانچ', priceFrom: 300000, priceTo: 200000 })
      .expect(400);
    await h.http
      .post(`/api/v1/biz/${biz.id}/services`)
      .set(auth(owner.token))
      .send({ title: 'برانچ', priceFrom: 300000 })
      .expect(201);
    const startsAt = new Date(Date.now() + 2 * 86400_000).toISOString();
    const ev = await h.http
      .post(`/api/v1/biz/${biz.id}/events`)
      .set(auth(owner.token))
      .send({ title: 'شب شعر', categoryId: cat.id, startsAt })
      .expect(201);
    expect(ev.body.status).toBe('PENDING');

    // C4: QR PNG + PDF.
    const png = await h.http.get(`/api/v1/biz/${biz.id}/qr`).set(auth(owner.token)).expect(200);
    expect(png.headers['content-type']).toBe('image/png');
    const pdf = await h.http
      .get(`/api/v1/biz/${biz.id}/qr?format=pdf`)
      .set(auth(owner.token))
      .buffer(true)
      .expect(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');

    // Admin approves business; event still hidden until approved too.
    await h.http
      .post(`/api/v1/admin/businesses/${biz.id}/status`)
      .set(auth(admin.token))
      .send({ status: 'APPROVED', foundingPartner: true })
      .expect(201);
    const place = await h.http
      .get(`/api/v1/businesses/${encodeURIComponent(biz.slug)}`)
      .expect(200);
    expect(place.body.services).toHaveLength(1);
    expect(place.body.gallery).toHaveLength(1);
    expect(place.body.coverUrl).toContain('/1440.webp');
    expect(place.body.qrToken).toBeUndefined();
    await h.http.get(`/api/v1/events/${ev.body.id}`).expect(404);
    await h.http
      .post(`/api/v1/admin/events/${ev.body.id}/status`)
      .set(auth(admin.token))
      .send({ status: 'PUBLISHED' })
      .expect(201);
    await h.http.get(`/api/v1/events/${ev.body.id}`).expect(200);

    // Founding partner → Business Plus for 3 months.
    const sub = await h.http
      .get(`/api/v1/biz/${biz.id}/subscription`)
      .set(auth(owner.token))
      .expect(200);
    expect(sub.body).toMatchObject({ tier: 'PLUS', subscription: { source: 'founding_partner' } });

    // Owner edit sends the event back to review.
    await h.http
      .patch(`/api/v1/biz/${biz.id}/events/${ev.body.id}`)
      .set(auth(owner.token))
      .send({ title: 'شب شعر و موسیقی' })
      .expect(200);
    await h.http.get(`/api/v1/events/${ev.body.id}`).expect(404);
  });
});
