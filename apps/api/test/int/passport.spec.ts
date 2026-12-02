import { auth, createHarness, eventually, Harness, makeBusiness } from '../harness';

describe('Planner + Passport (E, F) — core loop', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createHarness();
    await h.enableAllFlags();
  });
  afterAll(() => h.close());

  it('sign up → find → save → plan → check in → log → stamp → share card', async () => {
    const biz = await makeBusiness(h.prisma, { slug: 'loop-cafe', name: 'کافه حلقه' });
    const user = await h.login('09151111111');

    // Find.
    const found = await h.http
      .get(`/api/v1/discover/search?city=tehran&q=${encodeURIComponent('حلقه')}`)
      .expect(200);
    expect(found.body.items[0].id).toBe(biz.id);

    // Save (idempotent) and guest sync.
    await h.http
      .post('/api/v1/me/saved')
      .set(auth(user.token))
      .send({ targetType: 'BUSINESS', targetId: biz.id })
      .expect(201);
    await h.http
      .post('/api/v1/me/saved')
      .set(auth(user.token))
      .send({ targetType: 'BUSINESS', targetId: biz.id })
      .expect(201);
    const sync = await h.http
      .post('/api/v1/me/saved/sync')
      .set(auth(user.token))
      .send({
        items: [
          { targetType: 'BUSINESS', targetId: 'missing' },
          { targetType: 'BUSINESS', targetId: biz.id },
        ],
      })
      .expect(201);
    expect(sync.body.items).toHaveLength(1);
    expect(sync.body.items[0].card.title).toBe('کافه حلقه');

    // Plan with a reminder.
    const startsAt = new Date(Date.now() + 3600_000).toISOString();
    const plan = await h.http
      .post('/api/v1/me/planner')
      .set(auth(user.token))
      .send({ targetType: 'BUSINESS', targetId: biz.id, startsAt })
      .expect(201);
    expect(plan.body.title).toBe('کافه حلقه');

    // Go: QR check-in; second scan within 4h is refused.
    const ci = await h.http
      .post(`/api/v1/checkin/${biz.qrToken}`)
      .set(auth(user.token))
      .expect(201);
    const again = await h.http
      .post(`/api/v1/checkin/${biz.qrToken}`)
      .set(auth(user.token))
      .expect(409);
    expect(again.body.error).toMatchObject({
      code: 'CHECKIN_COOLDOWN',
      details: { checkInId: ci.body.checkIn.id },
    });
    await h.http.post('/api/v1/checkin/not-a-token').set(auth(user.token)).expect(404);

    // Log: rating only with a check-in.
    const cat = await h.prisma.category.findUniqueOrThrow({ where: { slug: 'food-dining' } });
    const noCi = await h.http
      .post('/api/v1/me/passport')
      .set(auth(user.token))
      .send({ categoryId: cat.id, title: 'یه جای دیگه', rating: 5 })
      .expect(400);
    expect(noCi.body.error.code).toBe('RATING_REQUIRES_CHECKIN');
    const entry = await h.http
      .post('/api/v1/me/passport')
      .set(auth(user.token))
      .send({ checkInId: ci.body.checkIn.id, rating: 5, note: 'عالی' })
      .expect(201);
    expect(entry.body).toMatchObject({ verified: true, rating: 5, title: 'کافه حلقه' });
    await h.http
      .post('/api/v1/me/passport')
      .set(auth(user.token))
      .send({ checkInId: ci.body.checkIn.id })
      .expect(400);
    const unverified = await h.http
      .post('/api/v1/me/passport')
      .set(auth(user.token))
      .send({ categoryId: cat.id, title: 'پیاده‌روی' })
      .expect(201);
    await h.http
      .patch(`/api/v1/me/passport/${unverified.body.id}`)
      .set(auth(user.token))
      .send({ rating: 4 })
      .expect(400);

    // Stamp job → earned + in-app notification.
    const stamps = await eventually(async () => {
      const r = await h.http.get('/api/v1/me/stamps').set(auth(user.token)).expect(200);
      return r.body.find(
        (s: { slug: string; earned: boolean }) => s.slug === 'first-step' && s.earned,
      )
        ? r.body
        : null;
    });
    expect(stamps.find((s: { slug: string }) => s.slug === 'explorer')).toMatchObject({
      earned: false,
      current: 1,
      target: 3,
    });
    const notes = await h.http.get('/api/v1/me/notifications').set(auth(user.token)).expect(200);
    expect(notes.body.items.some((n: { body: string }) => n.body === 'قدم اول')).toBe(true);

    // Stats + share card + social proof.
    const stats = await h.http.get('/api/v1/me/passport/stats').set(auth(user.token)).expect(200);
    expect(stats.body).toMatchObject({ total: 2, verified: 1 });
    expect(
      stats.body.categories.find((c: { slug: string }) => c.slug === 'food-dining').count,
    ).toBe(2);
    const card = await h.http
      .get(`/api/v1/me/passport/${entry.body.id}/card?format=square`)
      .set(auth(user.token))
      .expect(200);
    expect(card.headers['content-type']).toBe('image/png');
    expect(card.body.length).toBeGreaterThan(10_000);
    const place = await h.http.get('/api/v1/businesses/loop-cafe').expect(200);
    expect(place.body.weeklyVisitors).toBe(1);

    // Others can't read my entries.
    const other = await h.login('09152222222');
    await h.http.get(`/api/v1/me/passport/${entry.body.id}`).set(auth(other.token)).expect(404);
  });

  it('reminder arrives at the set time (short delay)', async () => {
    const biz = await makeBusiness(h.prisma);
    const user = await h.login('09153333333');
    const remindAt = new Date(Date.now() + 1500);
    const startsAt = new Date(Date.now() + 3600_000);
    await h.http
      .post('/api/v1/me/planner')
      .set(auth(user.token))
      .send({
        targetType: 'BUSINESS',
        targetId: biz.id,
        startsAt: startsAt.toISOString(),
        remindAt: remindAt.toISOString(),
      })
      .expect(201);
    expect(await h.prisma.notification.count({ where: { userId: user.userId } })).toBe(0);
    const n = await eventually(
      () => h.prisma.notification.findFirst({ where: { userId: user.userId } }),
      8000,
    );
    expect(n.createdAt.getTime()).toBeGreaterThanOrEqual(remindAt.getTime() - 50);
    expect(n.title).toContain('یادت نره');
  });

  it('a moved reminder does not fire at the old time', async () => {
    const user = await h.login('09154444444');
    const startsAt = new Date(Date.now() + 3600_000).toISOString();
    const e = await h.http
      .post('/api/v1/me/planner')
      .set(auth(user.token))
      .send({ title: 'سینما', startsAt, remindAt: new Date(Date.now() + 1000).toISOString() })
      .expect(201);
    await h.http
      .patch(`/api/v1/me/planner/${e.body.id}`)
      .set(auth(user.token))
      .send({ remindAt: new Date(Date.now() + 600_000).toISOString() })
      .expect(200);
    await new Promise((r) => setTimeout(r, 2000));
    expect(await h.prisma.notification.count({ where: { userId: user.userId } })).toBe(0);
  });
});
