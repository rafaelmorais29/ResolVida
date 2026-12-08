import { Injectable, NotFoundException } from '@nestjs/common';
import { startOfDay } from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { LifeDataService } from '../intelligence/life-data.service';

@Injectable()
export class InsightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifeData: LifeDataService,
  ) {}

  async get(workspaceId: string) {
    const analysis = await this.lifeData.analyze(workspaceId);
    const date = startOfDay(new Date());
    const stored = await this.prisma.dailyBriefing.findUnique({
      where: { workspaceId_date: { workspaceId, date } },
      select: { id: true },
    });
    if (!stored) {
      await this.lifeData.persist(workspaceId, analysis, analysis.briefing, 'DETERMINISTIC');
    }
    const [insights, recommendations, scores, history] = await Promise.all([
      this.prisma.insight.findMany({
        where: { workspaceId, status: { not: 'DISMISSED' } },
        orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
        take: 20,
      }),
      this.prisma.recommendation.findMany({
        where: { workspaceId, status: { not: 'DISMISSED' } },
        orderBy: [{ score: 'desc' }, { createdAt: 'desc' }],
        take: 10,
      }),
      this.prisma.lifeScore.findUnique({
        where: { workspaceId_date: { workspaceId, date } },
      }),
      this.prisma.lifeScore.findMany({
        where: { workspaceId },
        orderBy: { date: 'desc' },
        take: 30,
      }),
    ]);
    return {
      scores: scores
        ? {
            life: scores.life,
            financial: scores.financial,
            productivity: scores.productivity,
            focus: scores.focus,
            goalProgress: scores.goalProgress,
            consistency: scores.consistency,
          }
        : analysis.scores,
      insights: insights.map((insight) => ({
        id: insight.id,
        type: insight.type,
        severity: insight.severity,
        title: insight.title,
        body: insight.body,
        status: insight.status,
        data: insight.data,
        createdAt: insight.createdAt,
      })),
      recommendations: recommendations.map((recommendation) => ({
        id: recommendation.id,
        agent: recommendation.agent,
        title: recommendation.title,
        body: recommendation.body,
        rationale: recommendation.rationale,
        expectedImpact: recommendation.expectedImpact,
        effort: recommendation.effort,
        confidence: recommendation.confidence,
        score: recommendation.score,
        status: recommendation.status,
        metadata: recommendation.metadata,
        createdAt: recommendation.createdAt,
      })),
      history: history.reverse().map((score) => ({
        date: score.date,
        life: score.life,
        financial: score.financial,
        productivity: score.productivity,
        focus: score.focus,
        goalProgress: score.goalProgress,
        consistency: score.consistency,
      })),
      metrics: analysis.metrics,
      attention: analysis.briefing.attention,
    };
  }

  async updateInsight(workspaceId: string, id: string, status: 'NEW' | 'SEEN' | 'ACTED' | 'DISMISSED') {
    const insight = await this.prisma.insight.findFirst({ where: { id, workspaceId } });
    if (!insight) throw new NotFoundException('Insight não encontrado.');
    return this.prisma.insight.update({ where: { id }, data: { status } });
  }

  async updateRecommendation(
    workspaceId: string,
    id: string,
    status: 'NEW' | 'ACCEPTED' | 'DISMISSED' | 'DONE',
  ) {
    const recommendation = await this.prisma.recommendation.findFirst({
      where: { id, workspaceId },
    });
    if (!recommendation) throw new NotFoundException('Recomendação não encontrada.');
    return this.prisma.recommendation.update({ where: { id }, data: { status } });
  }
}
