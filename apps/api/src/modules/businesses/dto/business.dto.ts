import { BusinessStatus, PriceLevel } from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateBusinessDto {
  @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @IsString() categoryId!: string;
  @IsString() cityId!: string;
  @IsOptional() @IsString() areaId?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
}

export class UpdateBusinessDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() areaId?: string | null;
  @IsOptional() @IsString() @MaxLength(300) address?: string;
  @IsOptional() @IsLatitude() lat?: number;
  @IsOptional() @IsLongitude() lng?: number;
  @IsOptional() @Matches(/^[0-9+۰-۹ -]{5,20}$/) phone?: string;
  @IsOptional() @Matches(/^[a-zA-Z0-9_.]{1,30}$/) instagram?: string;
  @IsOptional() @IsUrl() website?: string;
  @IsOptional() @IsUrl() bookingUrl?: string;
  @IsOptional() @IsEnum(PriceLevel) priceLevel?: PriceLevel;
  @IsOptional() @IsObject() openingHours?: Record<string, Array<[string, string]>>;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) tags?: string[];
}

export class AdminBusinessStatusDto {
  @IsEnum(BusinessStatus) status!: BusinessStatus;
  /** On approval: mark as Founding Partner (grants 3 months of Business Plus). */
  @IsOptional() @IsBoolean() foundingPartner?: boolean;
}

export class AdminListBusinessesQuery {
  @IsOptional() @IsEnum(BusinessStatus) status?: BusinessStatus;
  @IsOptional() @IsString() q?: string;
}
