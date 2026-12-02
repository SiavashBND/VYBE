import webpush from 'web-push';
import { ConsolePushProvider } from './console-push.provider';
import { WebPushProvider } from './webpush.provider';
import { createPushAdapter } from '../adapters.module';
import { loadConfig } from '../../config';

const base = { DATABASE_URL: 'postgresql://u:p@h:5432/d', REDIS_URL: 'redis://h:6379' };
const target = { endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a' };

describe('Push adapter', () => {
  const keys = webpush.generateVAPIDKeys();

  it('console provider records pushes', async () => {
    const p = new ConsolePushProvider();
    await expect(p.send(target, { title: 't', body: 'b' })).resolves.toBe('sent');
    expect(p.sent).toHaveLength(1);
  });

  it('webpush maps 410 to gone', async () => {
    const client = { sendNotification: jest.fn().mockRejectedValue({ statusCode: 410 }) };
    const p = new WebPushProvider(keys.publicKey, keys.privateKey, 'mailto:a@b.c', client);
    await expect(p.send(target, { title: 't', body: 'b' })).resolves.toBe('gone');
  });

  it('switches provider via env', () => {
    expect(createPushAdapter(loadConfig(base))).toBeInstanceOf(ConsolePushProvider);
    const env = {
      ...base,
      PUSH_PROVIDER: 'webpush',
      VAPID_PUBLIC_KEY: keys.publicKey,
      VAPID_PRIVATE_KEY: keys.privateKey,
    };
    expect(createPushAdapter(loadConfig(env))).toBeInstanceOf(WebPushProvider);
  });
});
