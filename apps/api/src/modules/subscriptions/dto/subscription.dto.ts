import { PlanTier, SubscriberType } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class ActivateSubscriptionDto {
  @IsEnum(SubscriberType) subscriberType!: SubscriberType;
  @IsString() subscriberId!: string;
  @IsEnum(PlanTier) tier!: PlanTier;
  @IsOptional() @IsInt() @Min(1) @Max(36) months?: number;
  @IsOptional() @IsDateString() startsAt?: string;
}

export class UpdatePlanDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsInt() @Min(0) priceMonthly?: number | null;
  @IsOptional() @IsInt() @Min(0) priceYearly?: number | null;
  @IsOptional() @IsBoolean() active?: boolean;
  /** key → JSON value; null removes the entitlement. */
  @IsOptional() @IsObject() entitlements?: Record<string, unknown>;
}

export class ListSubscriptionsQuery {
  @IsOptional() @IsEnum(SubscriberType) subscriberType?: SubscriberType;
  @IsOptional() @IsString() subscriberId?: string;
}
