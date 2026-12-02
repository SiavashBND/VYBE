import { Injectable } from '@nestjs/common';
import { ReportStatus } from '@prisma/client';
import { PrismaService } from '../../infra/prisma.service';
import { RedisService } from '../../infra/redis.service';
import { HttpException, HttpStatus } from '@nestjs/common';
import type { CreateReportDto } from './dto/report.dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async create(reporterId: string, dto: CreateReportDto) {
    if ((await this.redis.hit(`reports:${reporterId}`, 3600)) > 20) {
      throw new HttpException(
        { code: 'TOO_MANY_REPORTS', message: 'Too many reports' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return this.prisma.report.create({ data: { reporterId, ...dto } });
  }

  list(status?: ReportStatus) {
    return this.prisma.report.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  setStatus(id: string, status: ReportStatus) {
    return this.prisma.report.update({ where: { id }, data: { status } });
  }

  countOpen() {
    return this.prisma.report.count({ where: { status: ReportStatus.OPEN } });
  }
}
