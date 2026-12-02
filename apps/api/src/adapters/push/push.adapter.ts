export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}
export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}
export type PushResult = 'sent' | 'gone' | 'failed';

export interface PushAdapter {
  /** Public key for the browser's PushManager.subscribe (null when push is disabled). */
  publicKey(): string | null;
  send(target: PushTarget, payload: PushPayload): Promise<PushResult>;
}
export const PUSH_ADAPTER = Symbol('PUSH_ADAPTER');
