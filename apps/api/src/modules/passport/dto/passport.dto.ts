import { Visibility } from '@prisma/client';
import {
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
  MinLength,
} from 'class-validator';

export class CreatePassportEntryDto {
  /** Links the entry to a QR check-in → verified, rating allowed. */
  @IsOptional() @IsString() checkInId?: string;
  @IsOptional() @IsString() businessId?: string;
  @IsOptional() @IsString() eventId?: string;
  /** Required when not linked to a check-in / business / event. */
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) title?: string;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @IsOptional() @IsInt() @Min(1) @Max(5) rating?: number;
  @IsOptional() @IsEnum(Visibility) visibility?: Visibility;
  @IsOptional() @IsDateString() happenedAt?: string;
}

export class UpdatePassportEntryDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) title?: string;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @IsOptional() @IsInt() @Min(1) @Max(5) rating?: number;
  @IsOptional() @IsEnum(Visibility) visibility?: Visibility;
}

export class PhotoDto {
  @Matches(/^uploads\/[\w-]+\/[\w-]+\.(jpg|png|webp)$/) key!: string;
}

export class CardQuery {
  @IsOptional() @IsIn(['story', 'square']) format?: 'story' | 'square';
}
