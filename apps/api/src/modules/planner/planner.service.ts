import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { PlannerStatus, Prisma, SavedTarget } from '@prisma/client';
import { FLAGS } from '@vybe/shared';
import { QueueService } from '../../common/queue/queue.service';
import { addDays } from '../../common/time';
import { PrismaService } from '../../infra/prisma.service';
import { BusinessesService } from '../businesses/businesses.service';
import { EventsService } from '../events/events.service';
import { FlagsService } from '../flags/flags.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ServicesService } from '../services/services.service';
import type { CreatePlannerEntryDto, UpdatePlannerEntryDto } from './dto/planner.dto';

const QUEUE = 'reminders';
const jobId = (entryId: string) => `reminder-${entryId}`;
const timeFmt = new Intl.DateTimeFormat('fa-IR', {
  timeZone: 'Asia/Tehran',
  hour: '2-digit',
  minute: '2-digit',
});

/** Personal calendar. Reminders are BullMQ delayed jobs → push + in-app notification. */
@Injectable()
export class PlannerService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queues: QueueService,
    private readonly notifications: NotificationsService,
    private readonly flags: FlagsService,
    private readonly businesses: BusinessesService,
    private readonly events: EventsService,
    private readonly services: ServicesService,
  ) {}

  onModuleInit(): void {
    this.queues.registerWorker<{ entryId: string; remindAt: string }>(QUEUE, async (job) => {
      await this.fireReminder(job.data.entryId, job.data.remindAt);
    });
  }

  async fireReminder(entryId: string, remindAt: string): Promise<boolean> {
    const e = await this.prisma.plannerEntry.findUnique({ where: { id: entryId } });
    // Stale job (entry deleted, done, or reminder moved) → ignore.
    if (!e || e.status !== PlannerStatus.PLANNED || e.remindAt?.toISOString() !== remindAt)
      return false;
    await this.notifications.notify(e.userId, {
      title: 'یادت نره! ⏰',
      body: `${e.title} · ساعت ${timeFmt.format(e.startsAt)}`,
      url: '/plan',
    });
    return true;
  }

  private async schedule(entry: {
    id: string;
    userId: string;
    remindAt: Date | null;
  }): Promise<void> {
    const q = this.queues.queue(QUEUE);
    await q.remove(jobId(entry.id)).catch(() => undefined);
    if (!entry.remindAt) return;
    if (!(await this.flags.isEnabled(FLAGS.PLANNER_REMINDERS, { userId: entry.userId }))) return;
    const delay = Math.max(0, entry.remindAt.getTime() - Date.now());
    await q.add(
      'remind',
      { entryId: entry.id, remindAt: entry.remindAt.toISOString() },
      { jobId: jobId(entry.id), delay, attempts: 3 },
    );
  }

  private async titleFor(type: SavedTarget, id: string): Promise<string> {
    if (type === SavedTarget.BUSINESS) {
      const [b] = await this.businesses.byIds([id]);
      if (!b) throw new NotFoundException('Place not found');
      return b.name;
    }
    if (type === SavedTarget.EVENT) return (await this.events.publicById(id)).title;
    const s = await this.services.publicById(id);
    if (!s) throw new NotFoundException('Service not found');
    return s.title;
  }

  list(userId: string, from?: string, to?: string) {
    const start = from ? new Date(from) : addDays(new Date(), -1);
    const end = to ? new Date(to) : addDays(start, 31);
    return this.prisma.plannerEntry.findMany({
      where: { userId, startsAt: { gte: start, lt: end } },
      orderBy: { startsAt: 'asc' },
    });
  }

  async create(userId: string, dto: CreatePlannerEntryDto) {
    if (Boolean(dto.targetType) !== Boolean(dto.targetId)) {
      throw new BadRequestException('targetType and targetId go together');
    }
    const title =
      dto.title ??
      (dto.targetType && dto.targetId
        ? await this.titleFor(dto.targetType, dto.targetId)
        : undefined);
    if (!title)
      throw new BadRequestException({ code: 'TITLE_REQUIRED', message: 'title is required' });
    this.checkTimes(dto.startsAt, dto.endsAt, dto.remindAt);
    const entry = await this.prisma.plannerEntry.create({
      data: {
        userId,
        title,
        targetType: dto.targetType,
        targetId: dto.targetId,
        startsAt: dto.startsAt,
        endsAt: dto.endsAt,
        remindAt: dto.remindAt,
        note: dto.note,
      },
    });
    await this.schedule(entry);
    return entry;
  }

  async update(userId: string, id: string, dto: UpdatePlannerEntryDto) {
    const e = await this.prisma.plannerEntry.findFirst({ where: { id, userId } });
    if (!e) throw new NotFoundException();
    this.checkTimes(
      dto.startsAt ?? e.startsAt.toISOString(),
      dto.endsAt ?? e.endsAt?.toISOString(),
      dto.remindAt ?? undefined,
    );
    const data: Prisma.PlannerEntryUpdateInput = { ...dto };
    const entry = await this.prisma.plannerEntry.update({ where: { id }, data });
    if (dto.remindAt !== undefined || dto.status !== undefined) await this.schedule(entry);
    return entry;
  }

  async remove(userId: string, id: string) {
    const res = await this.prisma.plannerEntry.deleteMany({ where: { id, userId } });
    if (!res.count) throw new NotFoundException();
    await this.queues
      .queue(QUEUE)
      .remove(jobId(id))
      .catch(() => undefined);
  }

  private checkTimes(startsAt: string, endsAt?: string, remindAt?: string) {
    if (endsAt && new Date(endsAt) <= new Date(startsAt))
      throw new BadRequestException('endsAt must be after startsAt');
    if (remindAt && new Date(remindAt) > new Date(startsAt))
      throw new BadRequestException('remindAt must be before startsAt');
  }
}
