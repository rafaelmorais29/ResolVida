import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import { CurrentWorkspace } from '../auth/current-user.decorator';
import { CalendarService } from './calendar.service';
import { CreateEventDto, UpdateEventDto } from './calendar.dto';

@ApiTags('Calendar')
@Controller('calendar')
@UseGuards(WorkspaceWriteGuard)
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  @Get('events')
  @ApiOperation({ summary: 'Lista eventos por intervalo' })
  list(
    @CurrentWorkspace() workspaceId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.calendar.list(workspaceId, from, to);
  }

  @Get('upcoming')
  @ApiOperation({ summary: 'Próximos eventos' })
  upcoming(@CurrentWorkspace() workspaceId: string) {
    return this.calendar.upcoming(workspaceId);
  }

  @Post('events')
  @ApiOperation({ summary: 'Cria um evento' })
  create(@CurrentWorkspace() workspaceId: string, @Body() dto: CreateEventDto) {
    return this.calendar.create(workspaceId, dto);
  }

  @Patch('events/:id')
  @ApiOperation({ summary: 'Atualiza um evento' })
  update(
    @CurrentWorkspace() workspaceId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
  ) {
    return this.calendar.update(workspaceId, id, dto);
  }

  @Delete('events/:id')
  @ApiOperation({ summary: 'Remove um evento' })
  remove(@CurrentWorkspace() workspaceId: string, @Param('id') id: string) {
    return this.calendar.remove(workspaceId, id);
  }
}
