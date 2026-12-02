import { ReportStatus } from '@prisma/client';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateReportDto {
  @IsIn(['business', 'event', 'passport_entry', 'user']) targetType!: string;
  @IsString() targetId!: string;
  @IsString() @MinLength(3) @MaxLength(500) reason!: string;
}

export class ReportStatusDto {
  @IsEnum(ReportStatus) status!: ReportStatus;
}

export class ListReportsQuery {
  @IsOptional() @IsEnum(ReportStatus) status?: ReportStatus;
}
