import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Public, Roles } from '../../common/auth/decorators';
import { CategoriesService } from './categories.service';
import { CategoryDto, InterestDto } from './dto/categories.dto';

@Controller()
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Public()
  @Get('categories')
  list() {
    return this.categories.list();
  }

  @Public()
  @Get('interests')
  interests() {
    return this.categories.listInterests();
  }

  @Roles(Role.ADMIN)
  @Get('admin/categories')
  adminList() {
    return this.categories.list(true);
  }

  @Roles(Role.ADMIN)
  @Post('admin/categories')
  create(@Body() dto: CategoryDto) {
    return this.categories.create(dto);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/categories/:id')
  update(@Param('id') id: string, @Body() dto: CategoryDto) {
    return this.categories.update(id, dto);
  }

  @Roles(Role.ADMIN)
  @Post('admin/interests')
  createInterest(@Body() dto: InterestDto) {
    return this.categories.createInterest(dto);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/interests/:id')
  updateInterest(@Param('id') id: string, @Body() dto: InterestDto) {
    return this.categories.updateInterest(id, dto);
  }
}
