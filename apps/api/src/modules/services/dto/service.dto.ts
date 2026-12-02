import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class ServiceDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) title?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsInt() @Min(0) priceFrom?: number;
  @IsOptional() @IsInt() @Min(0) priceTo?: number;
  @IsOptional() @IsInt() @Min(5) @Max(1440) durationMin?: number;
  @IsOptional() @IsUrl() bookingUrl?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class CreateServiceDto extends ServiceDto {
  @IsString() @MinLength(2) @MaxLength(80) declare title: string;
}
