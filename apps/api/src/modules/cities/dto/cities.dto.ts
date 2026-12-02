import {
  IsBoolean,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CityDto {
  @IsOptional() @Matches(/^[a-z0-9-]{2,40}$/) slug?: string;
  @IsOptional() @IsString() @MaxLength(60) name?: string;
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsLatitude() lat?: number;
  @IsOptional() @IsLongitude() lng?: number;
}

export class AreaDto {
  @Matches(/^[a-z0-9-]{2,40}$/) slug!: string;
  @IsString() @MaxLength(60) name!: string;
}
