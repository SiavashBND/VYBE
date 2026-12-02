import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { FLAGS } from '@vybe/shared';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { RequireFlag } from '../flags/require-flag.guard';
import { CreateReportDto, ListReportsQuery, ReportStatusDto } from './dto/report.dto';
import { ReportsService } from './reports.service';

@Controller()
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @RequireFlag(FLAGS.REPORTS)
  @Post('reports')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateReportDto) {
    return this.reports.create(user.id, dto);
  }

  @Roles(Role.ADMIN)
  @Get('admin/reports')
  list(@Query() q: ListReportsQuery) {
    return this.reports.list(q.status);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/reports/:id')
  setStatus(@Param('id') id: string, @Body() dto: ReportStatusDto) {
    return this.reports.setStatus(id, dto.status);
  }
}
