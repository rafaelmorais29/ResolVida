import { Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { startOfDay } from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { CurrentWorkspace } from '../auth/current-user.decorator';
import { LifeDataService } from '../intelligence/life-data.service';

@ApiTags('Life Graph')
@Controller('life-graph')
export class LifeGraphController {
  constructor(
    private readonly lifeData: LifeDataService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Grafo vivo que conecta identidade, metas, tarefas, hábitos e finanças' })
  async get(@CurrentWorkspace() workspaceId: string) {
    const analysis = await this.lifeData.analyze(workspaceId);
    return {
      ...analysis.lifeGraph,
      scores: analysis.scores,
      metrics: analysis.metrics,
      priorities: analysis.priorities.slice(0, 5),
    };
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Materializa um snapshot do Life Graph e recalcula scores' })
  async refresh(@CurrentWorkspace() workspaceId: string) {
    const analysis = await this.lifeData.analyze(workspaceId);
    const persisted = await this.lifeData.persist(
      workspaceId,
      analysis,
      analysis.briefing,
      'DETERMINISTIC',
    );
    return {
      ...persisted.lifeGraph,
      scores: persisted.scores,
      savedAt: new Date().toISOString(),
    };
  }

  @Get('timeline')
  @ApiOperation({ summary: 'Evolução diária do Life Graph' })
  async timeline(@CurrentWorkspace() workspaceId: string) {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    return this.prisma.lifeGraphSnapshot.findMany({
      where: { workspaceId, date: { gte: startOfDay(since) } },
      orderBy: { date: 'asc' },
      select: { date: true, stats: true, version: true },
      take: 60,
    });
  }
}
