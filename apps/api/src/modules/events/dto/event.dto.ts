import { EventStatus } from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class EventDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(100) title?: string;
  @IsOptional() @IsString() @MaxLength(3000) description?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() areaId?: string;
  @IsOptional() @IsString() @MaxLength(100) venueName?: string;
  @IsOptional() @IsLatitude() lat?: number;
  @IsOptional() @IsLongitude() lng?: number;
  @IsOptional() @IsDateString() startsAt?: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsInt() @Min(0) priceFrom?: number;
  @IsOptional() @IsInt() @Min(1) capacity?: number;
  @IsOptional() @IsUrl() ticketUrl?: string;
  @IsOptional() @IsUrl({ require_tld: false }) coverUrl?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) tags?: string[];
}

export class CreateEventDto extends EventDto {
  @IsString() @MinLength(2) @MaxLength(100) declare title: string;
  @IsString() declare categoryId: string;
  @IsDateString() declare startsAt: string;
}

export class AdminCreateEventDto extends CreateEventDto {
  @IsString() cityId!: string;
  @IsOptional() @IsEnum(EventStatus) status?: EventStatus;
}

export class AdminEventStatusDto {
  @IsEnum(EventStatus) status!: EventStatus;
}

export class AdminListEventsQuery {
  @IsOptional() @IsEnum(EventStatus) status?: EventStatus;
}
