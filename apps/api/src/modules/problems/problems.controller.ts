import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, type SessionUser } from '../auth/current-user.decorator';
import {
  CreateProblemDto,
  ProblemNoteDto,
  ProblemStatusDto,
  ProblemStepDto,
  ProblemStepStatusDto,
} from './problem.dto';
import { ProblemsService } from './problems.service';

@Controller('problems')
export class ProblemsController {
  constructor(private readonly problems: ProblemsService) {}

  @Get()
  async list(@CurrentUser() user: SessionUser) {
    return { items: await this.problems.list(user), aiAvailable: this.problems.aiAvailable };
  }

  @Get('availability')
  availability() {
    return { aiAvailable: this.problems.aiAvailable };
  }

  @Post()
  create(@CurrentUser() user: SessionUser, @Body() body: CreateProblemDto) {
    return this.problems.create(user, body);
  }

  @Get(':id')
  get(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.problems.get(user, id);
  }

  @Patch(':id')
  status(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ProblemStatusDto,
  ) {
    return this.problems.setStatus(user, id, body.status === 'resolved');
  }

  @Delete(':id')
  remove(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.problems.remove(user, id);
  }

  @Post(':id/notes')
  note(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ProblemNoteDto,
  ) {
    return this.problems.note(user, id, body.message);
  }

  @Post(':id/advice')
  @Throttle({ short: { limit: 6, ttl: 60_000 } })
  advise(@CurrentUser() user: SessionUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.problems.advise(user, id);
  }

  @Post(':id/steps')
  addStep(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ProblemStepDto,
  ) {
    return this.problems.addStep(user, id, body.title);
  }

  @Patch(':id/steps/:stepId')
  updateStep(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('stepId', ParseUUIDPipe) stepId: string,
    @Body() body: ProblemStepStatusDto,
  ) {
    return this.problems.setStepStatus(user, id, stepId, body.status === 'done');
  }

  @Delete(':id/steps/:stepId')
  removeStep(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('stepId', ParseUUIDPipe) stepId: string,
  ) {
    return this.problems.removeStep(user, id, stepId);
  }

  @Post(':id/steps/:stepId/task')
  createTask(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('stepId', ParseUUIDPipe) stepId: string,
  ) {
    return this.problems.createTask(user, id, stepId);
  }
}
