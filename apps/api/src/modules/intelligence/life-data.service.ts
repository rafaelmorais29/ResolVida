import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  LifeIntelligenceEngine,
  type BriefingOutput,
  type EngineInput,
  type EngineResult,
  type LifeProfileView,
  lifeIntelligenceEngine,
  startOfDay,
} from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';

@Injectable()
export class LifeDataService {
  private readonly engine: LifeIntelligenceEngine = lifeIntelligenceEngine;

  constructor(private readonly prisma: PrismaService) {}

  async loadInput(workspaceId: string, now = new Date()): Promise<EngineInput> {
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: { owner: true, lifeProfile: true },
    });
    if (!workspace) throw new NotFoundException('Workspace não encontrado.');

    const since = new Date(now);
    since.setDate(since.getDate() - 90);
    const until = new Date(now);
    until.setDate(until.getDate() + 120);

    const [tasks, goals, events, habits, expenses, incomes, subscriptions] = await Promise.all([
      this.prisma.task.findMany({
        where: { workspaceId, status: { not: 'ARCHIVED' } },
        orderBy: [{ dueAt: 'asc' }, { createdAt: 'desc' }],
        take: 200,
      }),
      this.prisma.goal.findMany({
        where: { workspaceId, status: { not: 'ARCHIVED' } },
        orderBy: [{ priority: 'desc' }, { targetDate: 'asc' }],
        take: 100,
      }),
      this.prisma.event.findMany({
        where: { workspaceId, startsAt: { gte: since, lte: until } },
        orderBy: { startsAt: 'asc' },
        take: 300,
      }),
      this.prisma.habit.findMany({
        where: { workspaceId, active: true },
        include: {
          logs: {
            where: { date: { gte: new Date(now.getTime() - 60 * 86_400_000) } },
            orderBy: { date: 'desc' },
          },
        },
        take: 50,
      }),
      this.prisma.expense.findMany({
        where: { workspaceId, occurredAt: { gte: since } },
        orderBy: { occurredAt: 'desc' },
        take: 500,
      }),
      this.prisma.income.findMany({
        where: { workspaceId, receivedAt: { gte: since } },
        orderBy: { receivedAt: 'desc' },
        take: 200,
      }),
      this.prisma.subscription.findMany({
        where: { workspaceId, status: { not: 'CANCELLED' } },
        take: 100,
      }),
    ]);

    const profile = workspace.lifeProfile;
    return {
      now,
      profile: {
        name: workspace.owner.name,
        currency: workspace.currency,
        locale: workspace.locale,
        monthlyIncome: Number(profile?.monthlyIncome ?? 0),
        debtAmount: Number(profile?.debtAmount ?? 0),
        emergencyFund: Number(profile?.emergencyFund ?? 0),
        hasDebt: profile?.hasDebt ?? false,
        savingsGoal: Number(profile?.savingsGoal ?? 0),
        sleepTarget: profile?.sleepTarget ?? '23:00',
        workStart: profile?.workStart ?? '09:00',
        workEnd: profile?.workEnd ?? '18:00',
        biggestConcern: profile?.biggestConcern ?? '',
        primaryGoal: profile?.primaryGoal ?? '',
        riskTolerance: (profile?.riskTolerance as EngineInput['profile']['riskTolerance']) ?? 'MODERATE',
      },
      tasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        status: task.status,
        priority: task.priority,
        impact: task.impact,
        dueAt: task.dueAt,
        completedAt: task.completedAt,
        category: task.category,
        createdAt: task.createdAt,
      })),
      goals: goals.map((goal) => ({
        id: goal.id,
        title: goal.title,
        status: goal.status,
        targetAmount: goal.targetAmount === null ? null : Number(goal.targetAmount),
        currentAmount: Number(goal.currentAmount),
        targetDate: goal.targetDate,
        createdAt: goal.createdAt,
        category: goal.category,
      })),
      events: events.map((event) => ({
        id: event.id,
        title: event.title,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        kind: event.kind,
        prepNeeded: event.prepNeeded,
      })),
      habits: habits.map((habit) => ({
        id: habit.id,
        title: habit.title,
        frequency: habit.frequency,
        targetPerWeek: habit.targetPerWeek,
        active: habit.active,
        color: habit.color,
        logs: habit.logs.map((log) => ({ date: log.date, completed: log.completed })),
      })),
      expenses: expenses.map((expense) => ({
        id: expense.id,
        description: expense.description,
        amount: Number(expense.amount),
        category: expense.category,
        essential: expense.essential,
        occurredAt: expense.occurredAt,
      })),
      incomes: incomes.map((income) => ({
        id: income.id,
        description: income.description,
        amount: Number(income.amount),
        recurring: income.recurring,
        receivedAt: income.receivedAt,
      })),
      subscriptions: subscriptions.map((subscription) => ({
        id: subscription.id,
        name: subscription.name,
        amount: Number(subscription.amount),
        billingCycle: subscription.billingCycle,
        essential: subscription.essential,
        lastUsedAt: subscription.lastUsedAt,
        nextChargeAt: subscription.nextChargeAt,
        status: subscription.status,
      })),
    };
  }

  async analyze(workspaceId: string, now = new Date()): Promise<EngineResult> {
    return this.engine.analyze(await this.loadInput(workspaceId, now));
  }

  async profileView(workspaceId: string): Promise<LifeProfileView> {
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: { owner: true, lifeProfile: true },
    });
    if (!workspace) throw new NotFoundException('Workspace não encontrado.');
    const profile = workspace.lifeProfile;
    return {
      id: workspace.id,
      name: workspace.owner.name,
      email: workspace.owner.email,
      avatarUrl: workspace.owner.avatarUrl,
      headline: profile?.headline ?? 'Sua vida, com direção.',
      biggestConcern: profile?.biggestConcern ?? '',
      primaryGoal: profile?.primaryGoal ?? '',
      dreams: profile?.dreams ?? [],
      monthlyIncome: Number(profile?.monthlyIncome ?? 0),
      hasDebt: profile?.hasDebt ?? false,
      debtAmount: Number(profile?.debtAmount ?? 0),
      savingsGoal: Number(profile?.savingsGoal ?? 0),
      sleepTarget: profile?.sleepTarget ?? '23:00',
      workStart: profile?.workStart ?? '09:00',
      workEnd: profile?.workEnd ?? '18:00',
      riskTolerance: (profile?.riskTolerance as LifeProfileView['riskTolerance']) ?? 'MODERATE',
      onboardingCompleted: profile?.onboardingCompleted ?? false,
      plan: workspace.plan,
      timezone: workspace.timezone,
      currency: workspace.currency,
      locale: workspace.locale,
    };
  }

  async persist(workspaceId: string, result: EngineResult, briefing: BriefingOutput, source: 'DETERMINISTIC' | 'OPENAI' | 'HYBRID', model?: string) {
    const date = startOfDay(new Date());
    const previous = await this.prisma.lifeScore.findFirst({
      where: { workspaceId, date: { lt: date } },
      orderBy: { date: 'desc' },
    });
    const deltas = {
      life: previous ? Math.round(result.scores.life - previous.life) : 0,
      financial: previous ? Math.round(result.scores.financial - previous.financial) : 0,
      productivity: previous ? Math.round(result.scores.productivity - previous.productivity) : 0,
      focus: previous ? Math.round(result.scores.focus - previous.focus) : 0,
      goalProgress: previous ? Math.round(result.scores.goalProgress - previous.goalProgress) : 0,
      consistency: previous ? Math.round(result.scores.consistency - previous.consistency) : 0,
    };
    const briefingWithDelta = { ...briefing, scoreDelta: deltas };

    await this.prisma.$transaction([
      this.prisma.lifeScore.upsert({
        where: { workspaceId_date: { workspaceId, date } },
        update: {
          life: Math.round(result.scores.life),
          financial: Math.round(result.scores.financial),
          productivity: Math.round(result.scores.productivity),
          focus: Math.round(result.scores.focus),
          goalProgress: Math.round(result.scores.goalProgress),
          consistency: Math.round(result.scores.consistency),
        },
        create: {
          workspaceId,
          date,
          life: Math.round(result.scores.life),
          financial: Math.round(result.scores.financial),
          productivity: Math.round(result.scores.productivity),
          focus: Math.round(result.scores.focus),
          goalProgress: Math.round(result.scores.goalProgress),
          consistency: Math.round(result.scores.consistency),
        },
      }),
      this.prisma.dailyBriefing.upsert({
        where: { workspaceId_date: { workspaceId, date } },
        update: {
          greeting: briefing.greeting,
          headline: briefing.headline,
          summary: briefing.summary,
          attention: briefing.attention as unknown as Prisma.InputJsonValue,
          waiting: briefing.waiting as unknown as Prisma.InputJsonValue,
          opportunities: briefing.opportunities as unknown as Prisma.InputJsonValue,
          risks: briefing.risks as unknown as Prisma.InputJsonValue,
          highestRoiAction: briefing.highestRoiAction as unknown as Prisma.InputJsonValue,
          priorities: result.priorities as unknown as Prisma.InputJsonValue,
          scores: result.scores as unknown as Prisma.InputJsonValue,
          scoreDelta: deltas as unknown as Prisma.InputJsonValue,
          source,
          model,
          generatedAt: new Date(),
        },
        create: {
          workspaceId,
          date,
          greeting: briefing.greeting,
          headline: briefing.headline,
          summary: briefing.summary,
          attention: briefing.attention as unknown as Prisma.InputJsonValue,
          waiting: briefing.waiting as unknown as Prisma.InputJsonValue,
          opportunities: briefing.opportunities as unknown as Prisma.InputJsonValue,
          risks: briefing.risks as unknown as Prisma.InputJsonValue,
          highestRoiAction: briefing.highestRoiAction as unknown as Prisma.InputJsonValue,
          priorities: result.priorities as unknown as Prisma.InputJsonValue,
          scores: result.scores as unknown as Prisma.InputJsonValue,
          scoreDelta: deltas as unknown as Prisma.InputJsonValue,
          source,
          model,
          generatedAt: new Date(),
        },
      }),
      this.prisma.lifeGraphSnapshot.upsert({
        where: {
          workspaceId_date_version: {
            workspaceId,
            date,
            version: 'v1',
          },
        },
        update: {
          nodes: result.lifeGraph.nodes as unknown as Prisma.InputJsonValue,
          edges: result.lifeGraph.edges as unknown as Prisma.InputJsonValue,
          stats: result.lifeGraph.stats as unknown as Prisma.InputJsonValue,
        },
        create: {
          workspaceId,
          date,
          version: 'v1',
          nodes: result.lifeGraph.nodes as unknown as Prisma.InputJsonValue,
          edges: result.lifeGraph.edges as unknown as Prisma.InputJsonValue,
          stats: result.lifeGraph.stats as unknown as Prisma.InputJsonValue,
        },
      }),
    ]);

    await this.prisma.insight.deleteMany({
      where: { workspaceId, status: 'NEW', createdAt: { gte: date } },
    });
    await this.prisma.recommendation.deleteMany({
      where: { workspaceId, status: 'NEW', createdAt: { gte: date } },
    });
    if (briefing.insights.length > 0) {
      await this.prisma.insight.createMany({
        data: briefing.insights.map((insight) => ({
          workspaceId,
          type: insight.type,
          severity: insight.severity,
          title: insight.title,
          body: insight.body,
          data: { href: insight.href, metric: insight.metric },
        })),
      });
    }
    if (briefing.recommendations.length > 0) {
      await this.prisma.recommendation.createMany({
        data: briefing.recommendations.map((rec) => ({
          workspaceId,
          agent: rec.agent,
          title: rec.title,
          body: rec.body,
          rationale: rec.rationale,
          expectedImpact: rec.expectedImpact,
          effort: rec.effort,
          confidence: rec.confidence,
          score: rec.score,
          metadata: { href: rec.href, actionLabel: rec.actionLabel, category: rec.category },
        })),
      });
    }

    return { ...result, briefing: briefingWithDelta, scoreDelta: deltas };
  }
}
