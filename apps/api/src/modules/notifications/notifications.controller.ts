import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import type { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser, Public } from '../../common/auth/decorators';
import { PushSubscribeDto, PushUnsubscribeDto } from './dto/push.dto';
import { NotificationsService } from './notifications.service';

@Controller()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get('me/notifications')
  list(@CurrentUser() user: AuthUser) {
    return this.notifications.list(user.id);
  }

  @Post('me/notifications/read')
  @HttpCode(204)
  async read(@CurrentUser() user: AuthUser): Promise<void> {
    await this.notifications.markAllRead(user.id);
  }

  @Public()
  @Get('push/public-key')
  publicKey() {
    return { publicKey: this.notifications.publicKey() };
  }

  @Post('me/push/subscribe')
  @HttpCode(204)
  async subscribe(@CurrentUser() user: AuthUser, @Body() dto: PushSubscribeDto): Promise<void> {
    await this.notifications.subscribe(user.id, dto);
  }

  @Post('me/push/unsubscribe')
  @HttpCode(204)
  async unsubscribe(@CurrentUser() user: AuthUser, @Body() dto: PushUnsubscribeDto): Promise<void> {
    await this.notifications.unsubscribe(user.id, dto.endpoint);
  }
}
