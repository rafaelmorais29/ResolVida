import { Injectable, NotFoundException } from '@nestjs/common';
import {
  LifeIntelligenceEngine,
  startOfDay,
  type BriefingOutput,
  type EngineResult,
} from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { AiService } from '../ai/ai.service';
import { LifeDataService } from '../intelligence/life-data.service';

@Injectable()
export class BriefingsService {
  private readonly engine: LifeIntelligenceEngine = new LifeIntelligenceEngine();

  constructor(
    private readonly prisma: PrismaService,
    private readonly lifeData: LifeDataService,
    private readonly ai: AiService,
  ) {}

  async today(workspaceId: string) {
    const date = startOfDay(new Date());
    const stored = await this.prisma.dailyBriefing.findUnique({
      where: { workspaceId_date: { workspaceId, date } },
    });
    if (stored) {
      return {
        id: stored.id,
        date: stored.date,
        greeting: stored.greeting,
        headline: stored.headline,
        summary: stored.summary,
        attention: stored.attention,
        waiting: stored.waiting,
        opportunities: stored.opportunities,
        risks: stored.risks,
        highestRoiAction: stored.highestRoiAction,
        priorities: stored.priorities,
        scores: stored.scores,
        scoreDelta: stored.scoreDelta,
        source: stored.source,
        model: stored.model,
        generatedAt: stored.generatedAt,
      };
    }
    return this.refresh(workspaceId, false);
  }

  async refresh(workspaceId: string, useAi = true) {
    const input = await this.lifeData.loadInput(workspaceId);
    let result = this.engine.analyze(input);
    let briefing = result.briefing;
    let source: 'DETERMINISTIC' | 'HYBRID' = 'DETERMINISTIC';
    let model: string | undefined;
    if (useAi) {
      const enriched = await this.ai.enrichBriefing(workspaceId, briefing, input, result);
      briefing = enriched.briefing;
      source = enriched.source;
      model = enriched.model;
    }
    const persisted = await this.lifeData.persist(
      workspaceId,
      result,
      briefing,
      source === 'HYBRID' ? 'HYBRID' : 'DETERMINISTIC',
      model,
    );
    return {
      ...persisted.briefing,
      priorities: persisted.priorities,
      source,
      model,
      generatedAt: persisted.briefing.generatedAt,
      insights: persisted.insights,
      recommendations: persisted.recommendations,
      lifeGraph: persisted.lifeGraph,
      metrics: persisted.metrics,
    };
  }

  async history(workspaceId: string, days = 7) {
    const from = new Date();
    from.setDate(from.getDate() - Math.min(30, Math.max(1, days)));
    return this.prisma.dailyBriefing.findMany({
      where: { workspaceId, date: { gte: startOfDay(from) } },
      orderBy: { date: 'desc' },
      select: {
        date: true,
        scores: true,
        headline: true,
        source: true,
      },
    });
  }

  async ensureForWorkspace(workspaceId: string) {
    const profile = await this.prisma.lifeProfile.findUnique({ where: { workspaceId } });
    if (!profile?.onboardingCompleted) return null;
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { plan: true },
    });
    if (!workspace) throw new NotFoundException('Workspace não encontrado.');
    return this.refresh(workspaceId, workspace.plan !== 'FREE');
  }
}
