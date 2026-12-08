import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Plan } from '@resolvida/shared';
import { CurrentUser, type SessionUser } from '../auth/current-user.decorator';
import {
  ContributeGoalDto,
  CreateGoalDto,
  SimulateGoalDto,
  UpdateGoalDto,
} from './goal.dto';
import { GoalsService } from './goals.service';

@ApiTags('Goals')
@Controller('goals')
export class GoalsController {
  constructor(private readonly goals: GoalsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista metas e planos de ação' })
  list(@CurrentUser() user: SessionUser) {
    return this.goals.list(user.workspaceId);
  }

  @Post()
  @UseGuards(WorkspaceWriteGuard)
  @ApiOperation({ summary: 'Cria uma meta (respeitando o plano)' })
  create(@CurrentUser() user: SessionUser, @Body() dto: CreateGoalDto) {
    return this.goals.create(user.workspaceId, user.plan as Plan, dto);
  }

  @Patch(':id')
  @UseGuards(WorkspaceWriteGuard)
  @ApiOperation({ summary: 'Atualiza uma meta' })
  update(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() dto: UpdateGoalDto,
  ) {
    return this.goals.update(user.workspaceId, id, dto);
  }

  @Post(':id/contribute')
  @UseGuards(WorkspaceWriteGuard)
  @ApiOperation({ summary: 'Registra aporte e atualiza progresso' })
  contribute(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() dto: ContributeGoalDto,
  ) {
    return this.goals.contribute(user.workspaceId, id, dto);
  }

  @Post(':id/simulate')
  @ApiOperation({ summary: 'Simula cenários futuros da meta (Elite)' })
  simulate(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() dto: SimulateGoalDto,
  ) {
    return this.goals.simulate(user.workspaceId, user.plan as Plan, id, dto);
  }

  @Delete(':id')
  @UseGuards(WorkspaceWriteGuard)
  @ApiOperation({ summary: 'Arquiva uma meta' })
  remove(@CurrentUser() user: SessionUser, @Param('id') id: string) {
    return this.goals.remove(user.workspaceId, id);
  }
}
