import { Injectable } from '@nestjs/common';
import { startOfDay, type DashboardData, type LifeGraph } from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { LifeDataService } from '../intelligence/life-data.service';

const isoDateKey = (date: Date) => date.toISOString().slice(0, 10);

const localDateKey = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

const addDaysKey = (key: string, days: number) => {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDateKey(date);
};

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifeData: LifeDataService,
  ) {}

  async get(workspaceId: string): Promise<DashboardData> {
    const now = new Date();
    const [profile, result, tasks, goals, habits, events, expenses, subscriptions, storedBriefing] =
      await Promise.all([
        this.lifeData.profileView(workspaceId),
        this.lifeData.analyze(workspaceId, now),
        this.prisma.task.findMany({
          where: { workspaceId, status: { not: 'ARCHIVED' } },
          orderBy: [{ status: 'asc' }, { dueAt: 'asc' }, { priority: 'desc' }],
          take: 60,
        }),
        this.prisma.goal.findMany({
          where: { workspaceId, status: { not: 'ARCHIVED' } },
          orderBy: [{ status: 'asc' }, { targetDate: 'asc' }],
          take: 30,
        }),
        this.prisma.habit.findMany({
          where: { workspaceId, active: true },
          include: {
            logs: {
              where: { date: { gte: new Date(now.getTime() - 60 * 86_400_000) } },
              orderBy: { date: 'desc' },
            },
          },
          orderBy: { createdAt: 'asc' },
          take: 20,
        }),
        this.prisma.event.findMany({
          where: {
            workspaceId,
            startsAt: { gte: new Date(now.getTime() - 12 * 3_600_000) },
            endsAt: { lte: new Date(now.getTime() + 21 * 86_400_000) },
          },
          orderBy: { startsAt: 'asc' },
          take: 40,
        }),
        this.prisma.expense.findMany({
          where: { workspaceId, occurredAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } },
          take: 500,
        }),
        this.prisma.subscription.findMany({
          where: { workspaceId, status: 'ACTIVE' },
          orderBy: { nextChargeAt: 'asc' },
          take: 50,
        }),
        this.prisma.dailyBriefing.findUnique({
          where: { workspaceId_date: { workspaceId, date: startOfDay(now) } },
          select: { id: true },
        }),
      ]);

    // Primeiro acesso do dia: materializa briefing, scores, insights e recomendações.
    if (!storedBriefing) {
      await this.lifeData.persist(workspaceId, result, result.briefing, 'DETERMINISTIC');
    }

    const todayKey = localDateKey(now, profile.timezone);
    const habitViews = habits.map((habit) => {
      const completedKeys = new Set(
        habit.logs.filter((log) => log.completed).map((log) => isoDateKey(log.date)),
      );
      let streak = 0;
      let cursor = todayKey;
      if (!completedKeys.has(cursor)) cursor = addDaysKey(cursor, -1);
      while (completedKeys.has(cursor)) {
        streak += 1;
        cursor = addDaysKey(cursor, -1);
      }
      return {
        id: habit.id,
        title: habit.title,
        color: habit.color,
        targetPerWeek: habit.targetPerWeek,
        checkedToday: completedKeys.has(todayKey),
        streak,
      };
    });

    const categoryTotals = new Map<string, number>();
    for (const expense of expenses) {
      categoryTotals.set(
        expense.category,
        (categoryTotals.get(expense.category) ?? 0) + Number(expense.amount),
      );
    }
    const expenseTotal = [...categoryTotals.values()].reduce((sum, value) => sum + value, 0);
    const expensesByCategory = [...categoryTotals.entries()]
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: expenseTotal > 0 ? Math.round((amount / expenseTotal) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const upcomingCharges = subscriptions
      .filter((subscription) => subscription.nextChargeAt)
      .slice(0, 5)
      .map((subscription) => ({
        id: subscription.id,
        name: subscription.name,
        amount: Number(subscription.amount),
        nextChargeAt: subscription.nextChargeAt!.toISOString(),
      }));

    const lifeGraph = result.lifeGraph as LifeGraph;

    return {
      profile,
      briefing: result.briefing,
      tasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        status: task.status,
        priority: task.priority,
        impact: task.impact,
        dueAt: task.dueAt?.toISOString() ?? null,
        category: task.category,
      })),
      goals: goals.map((goal) => ({
        id: goal.id,
        title: goal.title,
        status: goal.status,
        targetAmount: goal.targetAmount === null ? null : Number(goal.targetAmount),
        currentAmount: Number(goal.currentAmount),
        targetDate: goal.targetDate?.toISOString() ?? null,
      })),
      habits: habitViews,
      events: events.map((event) => ({
        id: event.id,
        title: event.title,
        startsAt: event.startsAt.toISOString(),
        endsAt: event.endsAt.toISOString(),
        kind: event.kind,
        location: event.location,
      })),
      finances: {
        monthlyIncome: result.metrics.monthlyIncome,
        monthlyBurn: result.metrics.monthlyBurn,
        monthlySavings: result.metrics.monthlySavings,
        savingsRate: result.metrics.savingsRate,
        expensesByCategory,
        subscriptions: subscriptions.map((subscription) => ({
          id: subscription.id,
          name: subscription.name,
          amount: Number(subscription.amount),
          billingCycle: subscription.billingCycle,
          essential: subscription.essential,
          lastUsedAt: subscription.lastUsedAt?.toISOString() ?? null,
        })),
        upcomingCharges,
      },
      insights: result.insights,
      lifeGraph,
    };
  }
}
