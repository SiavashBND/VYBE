import { IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpsertFlagDto {
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsInt() @Min(0) @Max(100) rollout?: number;
  @IsOptional() @IsArray() @IsString({ each: true }) cities?: string[];
  @IsOptional() @IsArray() @IsIn(['FREE', 'PLUS', 'VIP'], { each: true }) tiers?: string[];
  @IsOptional() @IsString() description?: string;
}
