import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentWorkspace } from '../auth/current-user.decorator';
import { BriefingsService } from './briefings.service';

@ApiTags('Briefings')
@Controller('briefings')
export class BriefingsController {
  constructor(private readonly briefings: BriefingsService) {}

  @Get('today')
  @ApiOperation({ summary: 'Briefing diário — o que exige atenção, o que espera, riscos e oportunidades' })
  today(@CurrentWorkspace() workspaceId: string) {
    return this.briefings.today(workspaceId);
  }

  @Post('refresh')
  @UseGuards(WorkspaceWriteGuard)
  @ApiOperation({ summary: 'Recalcula o briefing com o Life Intelligence Engine e IA' })
  refresh(@CurrentWorkspace() workspaceId: string) {
    return this.briefings.refresh(workspaceId, true);
  }

  @Get('history')
  @ApiOperation({ summary: 'Histórico de Life Scores e briefings' })
  history(@CurrentWorkspace() workspaceId: string, @Query('days') days?: string) {
    return this.briefings.history(workspaceId, days ? Number(days) : 7);
  }
}
