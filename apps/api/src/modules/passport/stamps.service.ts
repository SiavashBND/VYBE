import { Injectable, OnModuleInit } from '@nestjs/common';
import type { PassportEntry, Stamp } from '@prisma/client';
import type { StampProgress, StampRule } from '@vybe/shared';
import { QueueService } from '../../common/queue/queue.service';
import { PrismaService } from '../../infra/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

type EntryLite = Pick<PassportEntry, 'businessId' | 'verified'> & { category: { slug: string } };

const QUEUE = 'stamps';

export function parseRule(raw: unknown): StampRule | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.count !== 'number' || r.count < 1) return null;
  const categorySlug = typeof r.categorySlug === 'string' ? r.categorySlug : undefined;
  if (r.type === 'count')
    return { type: 'count', count: r.count, categorySlug, verifiedOnly: r.verifiedOnly === true };
  if (r.type === 'distinct_businesses')
    return { type: 'distinct_businesses', count: r.count, categorySlug };
  return null;
}

/** Current value of a rule for a user's entries. */
export function ruleProgress(rule: StampRule, entries: EntryLite[]): number {
  const inCat = entries.filter((e) => !rule.categorySlug || e.category.slug === rule.categorySlug);
  if (rule.type === 'count') return inCat.filter((e) => !rule.verifiedOnly || e.verified).length;
  return new Set(inCat.filter((e) => e.verified && e.businessId).map((e) => e.businessId)).size;
}

/** Stamp definitions live in the DB (admin); evaluation runs in a queue job after each entry. */
@Injectable()
export class StampsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queues: QueueService,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit(): void {
    this.queues.registerWorker<{ userId: string }>(QUEUE, async (job) => {
      await this.evaluate(job.data.userId);
    });
  }

  async enqueue(userId: string): Promise<void> {
    await this.queues.queue(QUEUE).add('evaluate', { userId });
  }

  private async load(userId: string) {
    const [stamps, entries, earned] = await Promise.all([
      this.prisma.stamp.findMany({ orderBy: { slug: 'asc' } }),
      this.prisma.passportEntry.findMany({
        where: { userId },
        select: { businessId: true, verified: true, category: { select: { slug: true } } },
      }),
      this.prisma.userStamp.findMany({ where: { userId } }),
    ]);
    return { stamps, entries, earned: new Map(earned.map((e) => [e.stampId, e.earnedAt])) };
  }

  /** Awards any newly reached stamps. Returns the new ones. */
  async evaluate(userId: string): Promise<Stamp[]> {
    const { stamps, entries, earned } = await this.load(userId);
    const awarded: Stamp[] = [];
    for (const s of stamps) {
      const rule = parseRule(s.rule);
      if (!rule || earned.has(s.id)) continue;
      if (ruleProgress(rule, entries) >= rule.count) {
        const res = await this.prisma.userStamp.createMany({
          data: [{ userId, stampId: s.id }],
          skipDuplicates: true,
        });
        if (res.count) awarded.push(s);
      }
    }
    for (const s of awarded) {
      await this.notifications.notify(userId, {
        title: 'یه مهر تازه گرفتی! 🎉',
        body: s.name,
        url: '/passport',
      });
    }
    return awarded;
  }

  /** Earned + locked stamps with progress. */
  async progress(userId: string): Promise<StampProgress[]> {
    const { stamps, entries, earned } = await this.load(userId);
    return stamps
      .map((s) => {
        const rule = parseRule(s.rule);
        const target = rule?.count ?? 1;
        const at = earned.get(s.id);
        return {
          slug: s.slug,
          name: s.name,
          description: s.description,
          iconUrl: s.iconUrl,
          earned: Boolean(at),
          earnedAt: at?.toISOString() ?? null,
          current: Math.min(rule ? ruleProgress(rule, entries) : 0, target),
          target,
        };
      })
      .sort(
        (a, b) =>
          Number(b.earned) - Number(a.earned) || b.current / b.target - a.current / a.target,
      );
  }

  // --- admin ---
  list() {
    return this.prisma.stamp.findMany({ orderBy: { slug: 'asc' } });
  }
  create(data: { slug: string; name: string; description: string; iconUrl: string; rule: object }) {
    return this.prisma.stamp.create({ data });
  }
  update(
    id: string,
    data: Partial<{ name: string; description: string; iconUrl: string; rule: object }>,
  ) {
    return this.prisma.stamp.update({ where: { id }, data });
  }
}
