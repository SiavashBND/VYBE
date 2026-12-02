import { Inject, Injectable } from '@nestjs/common';
import { PUSH_ADAPTER, PushAdapter, PushPayload } from '../../adapters/push/push.adapter';
import { PrismaService } from '../../infra/prisma.service';
import type { PushSubscribeDto } from './dto/push.dto';

/** In-app notifications + web push fan-out. */
@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PUSH_ADAPTER) private readonly push: PushAdapter,
  ) {}

  async notify(userId: string, payload: PushPayload): Promise<void> {
    await this.prisma.notification.create({
      data: { userId, title: payload.title, body: payload.body, url: payload.url },
    });
    const subs = await this.prisma.pushSubscription.findMany({ where: { userId } });
    for (const s of subs) {
      const res = await this.push.send(s, payload);
      if (res === 'gone')
        await this.prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => undefined);
    }
  }

  async list(userId: string) {
    const [items, unread] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { items, unread };
  }

  markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  subscribe(userId: string, dto: PushSubscribeDto) {
    return this.prisma.pushSubscription.upsert({
      where: { endpoint: dto.endpoint },
      create: { userId, endpoint: dto.endpoint, p256dh: dto.keys.p256dh, auth: dto.keys.auth },
      update: { userId, p256dh: dto.keys.p256dh, auth: dto.keys.auth },
    });
  }

  unsubscribe(userId: string, endpoint: string) {
    return this.prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
  }

  publicKey(): string | null {
    return this.push.publicKey();
  }
}
