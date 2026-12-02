import { Injectable, OnModuleInit } from '@nestjs/common';
import { AnalyticsType, Prisma } from '@prisma/client';
import { QueueService } from '../../common/queue/queue.service';
import { PrismaService } from '../../infra/prisma.service';

export interface TrackInput {
  type: AnalyticsType;
  userId?: string;
  anonId?: string;
  businessId?: string;
  eventId?: string;
  meta?: Prisma.InputJsonValue;
}

export interface StatsResult {
  from: string;
  to: string;
  totals: Record<AnalyticsType, number>;
  daily?: Array<{ day: string } & Partial<Record<AnalyticsType, number>>>;
}

const QUEUE = 'analytics';

/** Product analytics. Writes are async through a queue so tracking never slows requests. */
@Injectable()
export class AnalyticsService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queues: QueueService,
  ) {}

  onModuleInit(): void {
    this.queues.registerWorker<TrackInput & { at: string }>(
      QUEUE,
      async (job) => {
        const { at, ...data } = job.data;
        await this.prisma.analyticsEvent.create({ data: { ...data, createdAt: new Date(at) } });
      },
      10,
    );
  }

  async track(input: TrackInput): Promise<void> {
    await this.queues
      .queue(QUEUE)
      .add(input.type, { ...input, at: new Date().toISOString() }, { removeOnComplete: true });
  }

  /** Counts per type for a business (detailed = daily series too). */
  async businessStats(
    businessId: string,
    from: Date,
    to: Date,
    detailed: boolean,
  ): Promise<StatsResult> {
    const grouped = await this.prisma.analyticsEvent.groupBy({
      by: ['type'],
      where: { businessId, createdAt: { gte: from, lt: to } },
      _count: { _all: true },
    });
    const totals = Object.fromEntries(Object.values(AnalyticsType).map((t) => [t, 0])) as Record<
      AnalyticsType,
      number
    >;
    for (const g of grouped) totals[g.type] = g._count._all;
    const result: StatsResult = { from: from.toISOString(), to: to.toISOString(), totals };
    if (detailed) {
      const rows = await this.prisma.$queryRaw<
        Array<{ day: Date; type: AnalyticsType; n: bigint }>
      >`
        SELECT date_trunc('day', "createdAt" AT TIME ZONE 'Asia/Tehran') AS day, "type", count(*) AS n
        FROM "AnalyticsEvent"
        WHERE "businessId" = ${businessId} AND "createdAt" >= ${from} AND "createdAt" < ${to}
        GROUP BY 1, 2 ORDER BY 1`;
      const byDay = new Map<string, { day: string } & Partial<Record<AnalyticsType, number>>>();
      for (const r of rows) {
        const day = r.day.toISOString().slice(0, 10);
        const entry = byDay.get(day) ?? { day };
        entry[r.type] = Number(r.n);
        byDay.set(day, entry);
      }
      result.daily = [...byDay.values()];
    }
    return result;
  }

  /** Businesses with the most saves + check-ins recently ("trending"). */
  async trendingBusinessIds(since: Date, limit: number): Promise<string[]> {
    const rows = await this.prisma.analyticsEvent.groupBy({
      by: ['businessId'],
      where: {
        createdAt: { gte: since },
        type: { in: [AnalyticsType.CHECKIN, AnalyticsType.SAVE] },
        businessId: { not: null },
      },
      _count: { _all: true },
      orderBy: { _count: { businessId: 'desc' } },
      take: limit,
    });
    return rows.map((r) => r.businessId).filter((id): id is string => Boolean(id));
  }

  countSince(type: AnalyticsType, since: Date) {
    return this.prisma.analyticsEvent.count({ where: { type, createdAt: { gte: since } } });
  }
}
