export interface SignedUpload {
  url: string;
  method: 'PUT';
  headers: Record<string, string>;
  key: string;
  publicUrl: string;
}

export interface StorageAdapter {
  putObject(key: string, body: Buffer, contentType: string): Promise<string>;
  getObject(key: string): Promise<Buffer>;
  /** Signed URL a client can PUT the file to directly. */
  getSignedUploadUrl(key: string, contentType: string, expiresSec?: number): Promise<SignedUpload>;
  getSignedUrl(key: string, expiresSec?: number): Promise<string>;
  publicUrl(key: string): string;
  delete(key: string): Promise<void>;
}
export const STORAGE_ADAPTER = Symbol('STORAGE_ADAPTER');
