import { IsBoolean, IsInt, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CategoryDto {
  @IsOptional() @Matches(/^[a-z0-9-]{2,40}$/) slug?: string;
  @IsOptional() @IsString() @MaxLength(60) name?: string;
  @IsOptional() @IsString() icon?: string;
  @IsOptional() @IsInt() order?: number;
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsString() parentId?: string;
}

export class InterestDto {
  @Matches(/^[a-z0-9-]{2,40}$/) slug!: string;
  @IsString() @MaxLength(60) name!: string;
}
