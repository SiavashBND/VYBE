import webpush from 'web-push';
import type { PushAdapter, PushPayload, PushResult, PushTarget } from './push.adapter';

/** Standard Web Push (VAPID). */
export class WebPushProvider implements PushAdapter {
  constructor(
    private readonly vapidPublic: string,
    vapidPrivate: string,
    subject: string,
    private readonly client: Pick<typeof webpush, 'sendNotification'> = webpush,
  ) {
    webpush.setVapidDetails(subject, vapidPublic, vapidPrivate);
  }

  publicKey(): string | null {
    return this.vapidPublic;
  }

  async send(target: PushTarget, payload: PushPayload): Promise<PushResult> {
    try {
      await this.client.sendNotification(
        { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
        JSON.stringify(payload),
      );
      return 'sent';
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      return status === 404 || status === 410 ? 'gone' : 'failed';
    }
  }
}
