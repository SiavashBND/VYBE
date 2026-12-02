import { Controller, Get } from '@nestjs/common';
import { BusinessStatus, Role } from '@prisma/client';
import { Roles } from '../../common/auth/decorators';
import { addDays } from '../../common/time';
import { BusinessesService } from '../businesses/businesses.service';
import { EventsService } from '../events/events.service';
import { CheckInService } from '../passport/checkin.service';
import { PassportService } from '../passport/passport.service';
import { ReportsService } from '../reports/reports.service';
import { UsersService } from '../users/users.service';

/** Admin dashboard overview (north-star + queues). Resource CRUD lives in each module. */
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly users: UsersService,
    private readonly businesses: BusinessesService,
    private readonly events: EventsService,
    private readonly passport: PassportService,
    private readonly checkins: CheckInService,
    private readonly reports: ReportsService,
  ) {}

  @Get('overview')
  async overview() {
    const weekAgo = addDays(new Date(), -7);
    const [users, byStatus, pendingEvents, experiencesThisWeek, checkInsThisWeek, openReports] =
      await Promise.all([
        this.users.count(),
        this.businesses.countByStatus(),
        this.events.countPending(),
        this.passport.countVerifiedSince(weekAgo),
        this.checkins.countSince(weekAgo),
        this.reports.countOpen(),
      ]);
    const businesses = Object.fromEntries(
      Object.values(BusinessStatus).map((s) => [s, 0]),
    ) as Record<BusinessStatus, number>;
    for (const g of byStatus) businesses[g.status] = g._count._all;
    return { users, businesses, pendingEvents, experiencesThisWeek, checkInsThisWeek, openReports };
  }
}
