import { Companion, PriceLevel } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const NEAR = /^-?\d{1,2}(\.\d+)?,-?\d{1,3}(\.\d+)?$/;

export class HomeQuery {
  @IsString() city!: string;
  @IsOptional() @Matches(NEAR) near?: string;
}

export class SearchQuery {
  @IsString() city!: string;
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() area?: string;
  /** Comma separated: LOW,MID */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value))
  @IsArray()
  @IsEnum(PriceLevel, { each: true })
  price?: PriceLevel[];
  /** today | tomorrow | weekend | YYYY-MM-DD (events) */
  @IsOptional() @IsString() date?: string;
  @IsOptional() @Matches(NEAR) near?: string;
  @IsOptional() @IsIn(['places', 'events']) type?: 'places' | 'events';
  @IsOptional() @IsString() cursor?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(30) limit?: number;
}

export class NowQuery {
  @IsString() city!: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(30) @Max(720) minutes?: number;
  @IsOptional() @IsEnum(Companion) companion?: Companion;
  @IsOptional() @IsEnum(PriceLevel) budget?: PriceLevel;
  @IsOptional() @Matches(NEAR) near?: string;
}

export class HomeSectionDto {
  @IsString() cityId!: string;
  @IsString() @MaxLength(60) title!: string;
  @IsIn(['curated_list', 'this_week', 'near_me', 'trending']) type!: string;
  @IsOptional() @IsArray() items?: Array<{ targetType: 'BUSINESS' | 'EVENT'; targetId: string }>;
  @Type(() => Number) @IsInt() order!: number;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class UpdateHomeSectionDto {
  @IsOptional() @IsString() @MaxLength(60) title?: string;
  @IsOptional() @IsIn(['curated_list', 'this_week', 'near_me', 'trending']) type?: string;
  @IsOptional() @IsArray() items?: Array<{ targetType: 'BUSINESS' | 'EVENT'; targetId: string }>;
  @IsOptional() @Type(() => Number) @IsInt() order?: number;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class DateRangeQuery {
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
}
