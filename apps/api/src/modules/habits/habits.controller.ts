import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import type { Plan } from '@resolvida/shared';
import { CurrentUser, CurrentWorkspace, type SessionUser } from '../auth/current-user.decorator';
import { CreateHabitDto, UpdateHabitDto } from './habit.dto';
import { HabitsService } from './habits.service';

@ApiTags('Habits')
@Controller('habits')
@UseGuards(WorkspaceWriteGuard)
export class HabitsController {
  constructor(private readonly habits: HabitsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista hábitos com sequência e últimos 30 dias' })
  list(@CurrentWorkspace() workspaceId: string) {
    return this.habits.list(workspaceId);
  }

  @Post()
  @ApiOperation({ summary: 'Cria um hábito (respeitando o plano)' })
  create(@CurrentUser() user: SessionUser, @Body() dto: CreateHabitDto) {
    return this.habits.create(user.workspaceId, user.plan as Plan, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualiza um hábito' })
  update(
    @CurrentWorkspace() workspaceId: string,
    @Param('id') id: string,
    @Body() dto: UpdateHabitDto,
  ) {
    return this.habits.update(workspaceId, id, dto);
  }

  @Post(':id/check')
  @ApiOperation({ summary: 'Marca o hábito como feito hoje' })
  check(@CurrentWorkspace() workspaceId: string, @Param('id') id: string) {
    return this.habits.check(workspaceId, id);
  }

  @Delete(':id/check')
  @ApiOperation({ summary: 'Desmarca o hábito de hoje' })
  uncheck(@CurrentWorkspace() workspaceId: string, @Param('id') id: string) {
    return this.habits.uncheck(workspaceId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Arquiva um hábito' })
  remove(@CurrentWorkspace() workspaceId: string, @Param('id') id: string) {
    return this.habits.remove(workspaceId, id);
  }
}
