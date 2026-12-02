import { Logger } from '@nestjs/common';
import type { PushAdapter, PushPayload, PushResult, PushTarget } from './push.adapter';

export class ConsolePushProvider implements PushAdapter {
  private readonly logger = new Logger('ConsolePush');
  readonly sent: Array<{ target: PushTarget; payload: PushPayload }> = [];

  publicKey(): string | null {
    return null;
  }

  async send(target: PushTarget, payload: PushPayload): Promise<PushResult> {
    this.sent.push({ target, payload });
    this.logger.log(`push → ${payload.title}: ${payload.body}`);
    return 'sent';
  }
}
