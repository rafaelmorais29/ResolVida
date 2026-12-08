import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import type { Plan } from '@resolvida/shared';
import { CurrentUser, type SessionUser } from '../auth/current-user.decorator';
import { CreateTaskDto, UpdateTaskDto } from './task.dto';
import { TasksService } from './tasks.service';

@ApiTags('Tasks')
@Controller('tasks')
@UseGuards(WorkspaceWriteGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  @ApiOperation({ summary: 'Lista tarefas do workspace' })
  list(@CurrentUser() user: SessionUser, @Query('status') status?: string) {
    return this.tasks.list(user.workspaceId, status);
  }

  @Post()
  @ApiOperation({ summary: 'Cria uma tarefa (respeitando o plano)' })
  create(@CurrentUser() user: SessionUser, @Body() dto: CreateTaskDto) {
    return this.tasks.create(user.workspaceId, user.userId, user.plan as Plan, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualiza uma tarefa' })
  update(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasks.update(user.workspaceId, id, dto);
  }

  @Post(':id/toggle')
  @ApiOperation({ summary: 'Conclui ou reabre uma tarefa' })
  toggle(@CurrentUser() user: SessionUser, @Param('id') id: string) {
    return this.tasks.toggle(user.workspaceId, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Arquiva uma tarefa' })
  remove(@CurrentUser() user: SessionUser, @Param('id') id: string) {
    return this.tasks.remove(user.workspaceId, id);
  }
}
