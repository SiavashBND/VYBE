import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LocalStorageProvider } from './local-storage.provider';
import { S3StorageProvider } from './s3-storage.provider';
import { createStorageAdapter } from '../adapters.module';
import { loadConfig } from '../../config';

const base = { DATABASE_URL: 'postgresql://u:p@h:5432/d', REDIS_URL: 'redis://h:6379' };

describe('Storage adapter', () => {
  it('local provider round-trips files and signs uploads', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'vybe-storage-'));
    const s = new LocalStorageProvider(dir, 'http://api', 'secret-secret-123');
    await s.putObject('a/b.txt', Buffer.from('hi'), 'text/plain');
    expect((await s.getObject('a/b.txt')).toString()).toBe('hi');

    const up = await s.getSignedUploadUrl('a/c.jpg', 'image/jpeg');
    const u = new URL(up.url);
    const exp = Number(u.searchParams.get('exp'));
    expect(s.verify('a/c.jpg', exp, 'image/jpeg', u.searchParams.get('sig') ?? '')).toBe(true);
    expect(s.verify('a/c.jpg', exp, 'image/png', u.searchParams.get('sig') ?? '')).toBe(false);
    expect(s.verify('a/c.jpg', 1, 'image/jpeg', u.searchParams.get('sig') ?? '')).toBe(false);

    await s.delete('a/b.txt');
    await expect(s.getObject('a/b.txt')).rejects.toThrow();
  });

  it('local provider rejects path traversal', async () => {
    const s = new LocalStorageProvider('/tmp/x', 'http://api', 'secret-secret-123');
    await expect(s.getObject('../../etc/passwd')).rejects.toThrow();
  });

  it('switches provider via env', () => {
    expect(createStorageAdapter(loadConfig(base))).toBeInstanceOf(LocalStorageProvider);
    const s3 = createStorageAdapter(
      loadConfig({
        ...base,
        STORAGE_PROVIDER: 's3',
        S3_ACCESS_KEY: 'a',
        S3_SECRET_KEY: 'b',
        S3_ENDPOINT: 'http://minio:9000',
      }),
    );
    expect(s3).toBeInstanceOf(S3StorageProvider);
    expect(s3.publicUrl('k.jpg')).toBe('http://minio:9000/vybe-media/k.jpg');
  });
});
