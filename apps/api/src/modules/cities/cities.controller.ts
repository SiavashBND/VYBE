import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Public, Roles } from '../../common/auth/decorators';
import { CitiesService } from './cities.service';
import { AreaDto, CityDto } from './dto/cities.dto';

@Controller()
export class CitiesController {
  constructor(private readonly cities: CitiesService) {}

  @Public()
  @Get('cities')
  list() {
    return this.cities.list();
  }

  @Public()
  @Get('cities/:slug/areas')
  areas(@Param('slug') slug: string) {
    return this.cities.areas(slug);
  }

  @Roles(Role.ADMIN)
  @Get('admin/cities')
  adminList() {
    return this.cities.list(true);
  }

  @Roles(Role.ADMIN)
  @Post('admin/cities')
  create(@Body() dto: CityDto) {
    return this.cities.createCity(dto);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/cities/:id')
  update(@Param('id') id: string, @Body() dto: CityDto) {
    return this.cities.updateCity(id, dto);
  }

  @Roles(Role.ADMIN)
  @Get('admin/cities/:id/areas')
  adminAreas(@Param('id') id: string) {
    return this.cities.allAreas(id);
  }

  @Roles(Role.ADMIN)
  @Post('admin/cities/:id/areas')
  createArea(@Param('id') id: string, @Body() dto: AreaDto) {
    return this.cities.createArea(id, dto);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/areas/:id')
  updateArea(@Param('id') id: string, @Body() dto: AreaDto) {
    return this.cities.updateArea(id, dto);
  }
}
