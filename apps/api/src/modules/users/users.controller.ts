import { Body, Controller, Get, Param, Patch, Put, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthUser } from '../../common/auth/auth.types';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { AdminUpdateUserDto, ListUsersQuery, SetInterestsDto, UpdateMeDto } from './dto/users.dto';
import { UsersService } from './users.service';

@Controller()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.users.getMe(user.id);
  }

  @Patch('me')
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateMeDto) {
    return this.users.updateMe(user.id, dto);
  }

  @Put('me/interests')
  interests(@CurrentUser() user: AuthUser, @Body() dto: SetInterestsDto) {
    return this.users.setInterests(user.id, dto.interestIds);
  }

  @Roles(Role.ADMIN)
  @Get('admin/users')
  adminList(@Query() q: ListUsersQuery) {
    return this.users.adminList(q);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/users/:id')
  adminUpdate(@Param('id') id: string, @Body() dto: AdminUpdateUserDto) {
    return this.users.adminUpdate(id, dto);
  }
}
