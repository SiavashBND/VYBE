import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import type { SignedUpload, StorageAdapter } from './storage.adapter';

/**
 * Dev provider: stores files on disk. Uploads go to the API's signed PUT endpoint
 * (/api/v1/media/local/:key) and files are served from /media/:key.
 */
export class LocalStorageProvider implements StorageAdapter {
  constructor(
    private readonly dir: string,
    private readonly apiBaseUrl: string,
    private readonly secret: string,
  ) {}

  private path(key: string): string {
    const safe = normalize(key).replace(/^(\.\.(\/|\\|$))+/, '');
    if (safe.includes('..')) throw new Error('invalid key');
    return join(this.dir, safe);
  }

  sign(key: string, exp: number, contentType: string): string {
    return createHmac('sha256', this.secret).update(`${key}|${exp}|${contentType}`).digest('hex');
  }

  verify(key: string, exp: number, contentType: string, sig: string): boolean {
    if (!Number.isFinite(exp) || exp < Date.now() / 1000) return false;
    const expected = Buffer.from(this.sign(key, exp, contentType));
    const given = Buffer.from(sig);
    return expected.length === given.length && timingSafeEqual(expected, given);
  }

  async putObject(key: string, body: Buffer, _contentType?: string): Promise<string> {
    const p = this.path(key);
    await mkdir(dirname(p), { recursive: true });
    await writeFile(p, body);
    return this.publicUrl(key);
  }

  getObject(key: string): Promise<Buffer> {
    return readFile(this.path(key));
  }

  async getSignedUploadUrl(
    key: string,
    contentType: string,
    expiresSec = 600,
  ): Promise<SignedUpload> {
    const exp = Math.floor(Date.now() / 1000) + expiresSec;
    const sig = this.sign(key, exp, contentType);
    const url = `${this.apiBaseUrl}/api/v1/media/local/${encodeURIComponent(key)}?exp=${exp}&sig=${sig}`;
    return {
      url,
      method: 'PUT',
      headers: { 'content-type': contentType },
      key,
      publicUrl: this.publicUrl(key),
    };
  }

  async getSignedUrl(key: string): Promise<string> {
    return this.publicUrl(key);
  }

  publicUrl(key: string): string {
    return `${this.apiBaseUrl}/media/${key}`;
  }

  async delete(key: string): Promise<void> {
    await rm(this.path(key), { force: true });
  }
}
