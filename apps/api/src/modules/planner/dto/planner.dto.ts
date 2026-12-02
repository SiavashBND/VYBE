import { PlannerStatus, SavedTarget } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class SaveDto {
  @IsEnum(SavedTarget) targetType!: SavedTarget;
  @IsString() targetId!: string;
}

export class SyncSavedDto {
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => SaveDto)
  items!: SaveDto[];
}

export class PlannerQuery {
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
}

export class CreatePlannerEntryDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) title?: string;
  @IsOptional() @IsEnum(SavedTarget) targetType?: SavedTarget;
  @IsOptional() @IsString() targetId?: string;
  @IsDateString() startsAt!: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsDateString() remindAt?: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class UpdatePlannerEntryDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) title?: string;
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsDateString() remindAt?: string | null;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
  @IsOptional() @IsEnum(PlannerStatus) status?: PlannerStatus;
}
