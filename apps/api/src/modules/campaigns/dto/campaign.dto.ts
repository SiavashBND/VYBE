import { IsBoolean, IsDateString, IsIn, IsOptional, IsString } from 'class-validator';

export const PLACEMENTS = ['home_featured', 'category_top'] as const;
export type Placement = (typeof PLACEMENTS)[number];

export class CampaignDto {
  @IsString() businessId!: string;
  @IsIn(PLACEMENTS) placement!: Placement;
  @IsString() cityId!: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class UpdateCampaignDto {
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}
