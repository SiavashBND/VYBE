import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PlanTier, Prisma, SubscriberType, SubStatus } from '@prisma/client';
import type { EntitlementKey } from '@vybe/shared';
import { PrismaService } from '../../infra/prisma.service';
import type { ActivateSubscriptionDto, UpdatePlanDto } from './dto/subscription.dto';

export interface Subject {
  type: SubscriberType;
  id: string;
}

const FOUNDING_PARTNER_MONTHS = 3;

/**
 * Plans, entitlements and subscriptions for both USER and BUSINESS subscribers.
 * Features read entitlements via `entitlement()`; never branch on plan names.
 */
@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  private activeWhere(
    type: SubscriberType,
    id: string,
    now = new Date(),
  ): Prisma.SubscriptionWhereInput {
    return {
      subscriberType: type,
      subscriberId: id,
      status: SubStatus.ACTIVE,
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    };
  }

  async activeSubscription(type: SubscriberType, id: string) {
    return this.prisma.subscription.findFirst({
      where: this.activeWhere(type, id),
      include: { plan: true },
      orderBy: { startsAt: 'desc' },
    });
  }

  async tierFor(type: SubscriberType | 'USER' | 'BUSINESS', id: string): Promise<PlanTier> {
    const sub = await this.activeSubscription(type as SubscriberType, id);
    return sub?.plan.tier ?? PlanTier.FREE;
  }

  /** Entitlement value for a subject: active plan, falling back to the FREE plan. */
  async entitlement<T extends Prisma.JsonValue = Prisma.JsonValue>(
    subject: Subject,
    key: EntitlementKey,
  ): Promise<T | null> {
    const sub = await this.activeSubscription(subject.type, subject.id);
    const planId =
      sub?.planId ??
      (
        await this.prisma.plan.findUnique({
          where: { subscriberType_tier: { subscriberType: subject.type, tier: PlanTier.FREE } },
          select: { id: true },
        })
      )?.id;
    if (!planId) return null;
    const ent = await this.prisma.planEntitlement.findUnique({
      where: { planId_key: { planId, key } },
    });
    return (ent?.value as T | undefined) ?? null;
  }

  /** Truthy entitlement (true, non-zero number, non-empty string). */
  async hasEntitlement(subject: Subject, key: EntitlementKey): Promise<boolean> {
    const v = await this.entitlement(subject, key);
    return v !== null && v !== false && v !== 0 && v !== '';
  }

  // --- admin ---
  listPlans() {
    return this.prisma.plan.findMany({
      include: { entitlements: { orderBy: { key: 'asc' } } },
      orderBy: [{ subscriberType: 'asc' }, { tier: 'asc' }],
    });
  }

  async updatePlan(id: string, dto: UpdatePlanDto) {
    const plan = await this.prisma.plan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException();
    return this.prisma.$transaction(async (tx) => {
      await tx.plan.update({
        where: { id },
        data: {
          name: dto.name,
          priceMonthly: dto.priceMonthly,
          priceYearly: dto.priceYearly,
          active: dto.active,
        },
      });
      for (const [key, value] of Object.entries(dto.entitlements ?? {})) {
        if (value === null) {
          await tx.planEntitlement.deleteMany({ where: { planId: id, key } });
        } else {
          await tx.planEntitlement.upsert({
            where: { planId_key: { planId: id, key } },
            create: { planId: id, key, value: value as Prisma.InputJsonValue },
            update: { value: value as Prisma.InputJsonValue },
          });
        }
      }
      return tx.plan.findUnique({ where: { id }, include: { entitlements: true } });
    });
  }

  listSubscriptions(filter: { subscriberType?: SubscriberType; subscriberId?: string }) {
    return this.prisma.subscription.findMany({
      where: filter,
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  /** Manual activation by admin (MVP has no payment gateway). Ends previous active subs. */
  async activate(dto: ActivateSubscriptionDto, source = 'admin') {
    const plan = await this.prisma.plan.findUnique({
      where: { subscriberType_tier: { subscriberType: dto.subscriberType, tier: dto.tier } },
    });
    if (!plan || !plan.active) throw new BadRequestException('Plan not available');
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : new Date();
    const endsAt = dto.months ? addMonths(startsAt, dto.months) : null;
    return this.prisma.$transaction(async (tx) => {
      await tx.subscription.updateMany({
        where: {
          subscriberType: dto.subscriberType,
          subscriberId: dto.subscriberId,
          status: SubStatus.ACTIVE,
        },
        data: { status: SubStatus.CANCELLED },
      });
      return tx.subscription.create({
        data: {
          subscriberType: dto.subscriberType,
          subscriberId: dto.subscriberId,
          planId: plan.id,
          startsAt,
          endsAt,
          source,
        },
        include: { plan: true },
      });
    });
  }

  async cancel(id: string) {
    return this.prisma.subscription.update({
      where: { id },
      data: { status: SubStatus.CANCELLED },
    });
  }

  /** Founding Partner: 3 months of Business Plus. */
  grantFoundingPartner(businessId: string) {
    return this.activate(
      {
        subscriberType: SubscriberType.BUSINESS,
        subscriberId: businessId,
        tier: PlanTier.PLUS,
        months: FOUNDING_PARTNER_MONTHS,
      },
      'founding_partner',
    );
  }

  /** Marks subscriptions whose end date passed as EXPIRED (run periodically). */
  expireDue() {
    return this.prisma.subscription.updateMany({
      where: { status: SubStatus.ACTIVE, endsAt: { lte: new Date() } },
      data: { status: SubStatus.EXPIRED },
    });
  }
}

function addMonths(d: Date, months: number): Date {
  const out = new Date(d);
  out.setUTCMonth(out.getUTCMonth() + months);
  return out;
}
