import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { SignedUpload, StorageAdapter } from './storage.adapter';

export interface S3Options {
  endpoint?: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl?: string;
}

/** S3-compatible storage (ArvanCloud, MinIO, ...). */
export class S3StorageProvider implements StorageAdapter {
  private readonly client: S3Client;

  constructor(private readonly opts: S3Options) {
    this.client = new S3Client({
      endpoint: opts.endpoint,
      region: opts.region,
      forcePathStyle: Boolean(opts.endpoint),
      credentials: { accessKeyId: opts.accessKeyId, secretAccessKey: opts.secretAccessKey },
    });
  }

  async putObject(key: string, body: Buffer, contentType: string): Promise<string> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.opts.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
    return this.publicUrl(key);
  }

  async getObject(key: string): Promise<Buffer> {
    const res = await this.client.send(
      new GetObjectCommand({ Bucket: this.opts.bucket, Key: key }),
    );
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) throw new Error(`empty object ${key}`);
    return Buffer.from(bytes);
  }

  async getSignedUploadUrl(
    key: string,
    contentType: string,
    expiresSec = 600,
  ): Promise<SignedUpload> {
    const cmd = new PutObjectCommand({
      Bucket: this.opts.bucket,
      Key: key,
      ContentType: contentType,
    });
    const url = await getSignedUrl(this.client, cmd, { expiresIn: expiresSec });
    return {
      url,
      method: 'PUT',
      headers: { 'content-type': contentType },
      key,
      publicUrl: this.publicUrl(key),
    };
  }

  getSignedUrl(key: string, expiresSec = 600): Promise<string> {
    return getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.opts.bucket, Key: key }), {
      expiresIn: expiresSec,
    });
  }

  publicUrl(key: string): string {
    const base = this.opts.publicBaseUrl ?? `${this.opts.endpoint}/${this.opts.bucket}`;
    return `${base.replace(/\/$/, '')}/${key}`;
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.opts.bucket, Key: key }));
  }
}
