import { auth, createHarness, Harness } from '../harness';

describe('Feature flags (A6)', () => {
  let h: Harness;
  beforeAll(async () => (h = await createHarness()));
  afterAll(() => h.close());

  it('flags default OFF and gate their routes', async () => {
    const flags = await h.http.get('/api/v1/flags').expect(200);
    expect(flags.body['discover.now']).toBe(false);
    const res = await h.http.get('/api/v1/discover/now?city=tehran').expect(404);
    expect(res.body.error.code).toBe('FEATURE_DISABLED');
  });

  it('toggling a flag in admin changes behavior without deploy', async () => {
    const admin = await h.login('09120000001', 'ADMIN');
    await h.http
      .put('/api/v1/admin/flags/discover.now')
      .set(auth(admin.token))
      .send({ enabled: true, rollout: 100 })
      .expect(200);
    await h.http.get('/api/v1/discover/now?city=tehran').expect(200);
    expect((await h.http.get('/api/v1/flags')).body['discover.now']).toBe(true);
    await h.http
      .put('/api/v1/admin/flags/discover.now')
      .set(auth(admin.token))
      .send({ enabled: false })
      .expect(200);
    await h.http.get('/api/v1/discover/now?city=tehran').expect(404);
  });

  it('targets city and plan tier', async () => {
    await h.setFlag('planner', true, { cities: ['shiraz'] });
    const user = await h.login('09127777777');
    await h.http.get('/api/v1/me/saved').set(auth(user.token)).expect(404);
    await h.setFlag('planner', true, { tiers: ['PLUS'] });
    await h.http.get('/api/v1/me/saved').set(auth(user.token)).expect(404);
    const admin = await h.login('09120000001', 'ADMIN');
    await h.http
      .post('/api/v1/admin/subscriptions')
      .set(auth(admin.token))
      .send({ subscriberType: 'USER', subscriberId: user.userId, tier: 'PLUS', months: 1 })
      .expect(201);
    await h.http.get('/api/v1/me/saved').set(auth(user.token)).expect(200);
  });

  it('non-admins cannot edit flags', async () => {
    const user = await h.login('09128888888');
    await h.http
      .put('/api/v1/admin/flags/planner')
      .set(auth(user.token))
      .send({ enabled: true })
      .expect(403);
  });
});
