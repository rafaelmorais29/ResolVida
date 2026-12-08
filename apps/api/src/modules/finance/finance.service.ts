import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CATEGORY_LABELS } from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { LifeDataService } from '../intelligence/life-data.service';
import {
  CreateExpenseDto,
  CreateIncomeDto,
  CreateSubscriptionDto,
  UpdateSubscriptionDto,
} from './finance.dto';

const monthlyEquivalent = (amount: number, cycle: string) => {
  if (cycle === 'YEARLY') return amount / 12;
  if (cycle === 'WEEKLY') return (amount * 52) / 12;
  return amount;
};

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifeData: LifeDataService,
  ) {}

  async summary(workspaceId: string) {
    const now = new Date();
    const since = new Date(now.getTime() - 30 * 86_400_000);
    const [analysis, expenses, incomes, subscriptions, profile] = await Promise.all([
      this.lifeData.analyze(workspaceId),
      this.prisma.expense.findMany({
        where: { workspaceId, occurredAt: { gte: since } },
        orderBy: { occurredAt: 'desc' },
        take: 100,
      }),
      this.prisma.income.findMany({
        where: { workspaceId, receivedAt: { gte: since } },
        orderBy: { receivedAt: 'desc' },
        take: 100,
      }),
      this.prisma.subscription.findMany({
        where: { workspaceId, status: { not: 'CANCELLED' } },
        orderBy: { nextChargeAt: 'asc' },
        take: 100,
      }),
      this.prisma.lifeProfile.findUnique({ where: { workspaceId } }),
    ]);

    const byCategory = new Map<string, number>();
    for (const expense of expenses) {
      byCategory.set(expense.category, (byCategory.get(expense.category) ?? 0) + Number(expense.amount));
    }
    const totalExpenses = [...byCategory.values()].reduce((sum, value) => sum + value, 0);
    const subsMonthly = subscriptions
      .filter((subscription) => subscription.status === 'ACTIVE')
      .reduce(
        (sum, subscription) =>
          sum + monthlyEquivalent(Number(subscription.amount), subscription.billingCycle),
        0,
      );

    return {
      currency: profile ? 'BRL' : 'BRL',
      monthlyIncome: analysis.metrics.monthlyIncome,
      monthlyBurn: analysis.metrics.monthlyBurn,
      monthlySavings: analysis.metrics.monthlySavings,
      savingsRate: analysis.metrics.savingsRate,
      emergencyMonths: analysis.metrics.emergencyMonths,
      emergencyFund: Number(profile?.emergencyFund ?? 0),
      debtAmount: Number(profile?.debtAmount ?? 0),
      unusedSubscriptionAnnual: analysis.metrics.unusedSubscriptionAnnual,
      subscriptionsMonthly: Math.round(subsMonthly * 100) / 100,
      expensesByCategory: [...byCategory.entries()]
        .map(([category, amount]) => ({
          category,
          label: CATEGORY_LABELS[category] ?? category,
          amount,
          percentage: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
        }))
        .sort((a, b) => b.amount - a.amount),
      recentExpenses: expenses.slice(0, 20).map((expense) => ({
        id: expense.id,
        description: expense.description,
        amount: Number(expense.amount),
        category: expense.category,
        label: CATEGORY_LABELS[expense.category] ?? expense.category,
        essential: expense.essential,
        occurredAt: expense.occurredAt,
      })),
      incomes: incomes.map((income) => ({
        id: income.id,
        description: income.description,
        amount: Number(income.amount),
        source: income.source,
        recurring: income.recurring,
        receivedAt: income.receivedAt,
      })),
      subscriptions: subscriptions.map((subscription) => ({
        id: subscription.id,
        name: subscription.name,
        amount: Number(subscription.amount),
        billingCycle: subscription.billingCycle,
        monthlyEquivalent: Math.round(
          monthlyEquivalent(Number(subscription.amount), subscription.billingCycle) * 100,
        ) / 100,
        nextChargeAt: subscription.nextChargeAt,
        lastUsedAt: subscription.lastUsedAt,
        essential: subscription.essential,
        status: subscription.status,
        unused:
          !subscription.essential &&
          (!subscription.lastUsedAt ||
            now.getTime() - subscription.lastUsedAt.getTime() > 45 * 86_400_000),
      })),
      upcomingCharges: subscriptions
        .filter(
          (subscription) =>
            subscription.nextChargeAt && subscription.nextChargeAt.getTime() >= now.getTime() - 86_400_000,
        )
        .slice(0, 6)
        .map((subscription) => ({
          id: subscription.id,
          name: subscription.name,
          amount: Number(subscription.amount),
          nextChargeAt: subscription.nextChargeAt,
        })),
      score: analysis.scores.financial,
      recommendations: analysis.recommendations.filter((item) => item.category === 'FINANCIAL'),
    };
  }

  async listExpenses(workspaceId: string) {
    return this.prisma.expense.findMany({
      where: { workspaceId },
      orderBy: { occurredAt: 'desc' },
      take: 200,
    });
  }

  async createExpense(workspaceId: string, dto: CreateExpenseDto) {
    return this.prisma.expense.create({
      data: {
        workspaceId,
        description: dto.description,
        amount: dto.amount,
        category: dto.category,
        essential: dto.essential ?? false,
        occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : new Date(),
        subscriptionId: dto.subscriptionId ?? undefined,
      },
    });
  }

  async createIncome(workspaceId: string, dto: CreateIncomeDto) {
    return this.prisma.income.create({
      data: {
        workspaceId,
        description: dto.description,
        amount: dto.amount,
        source: dto.source,
        recurring: dto.recurring ?? false,
        receivedAt: dto.receivedAt ? new Date(dto.receivedAt) : new Date(),
      },
    });
  }

  async createSubscription(workspaceId: string, dto: CreateSubscriptionDto) {
    return this.prisma.subscription.create({
      data: {
        workspaceId,
        name: dto.name,
        amount: dto.amount,
        billingCycle: dto.billingCycle ?? 'MONTHLY',
        nextChargeAt: dto.nextChargeAt ? new Date(dto.nextChargeAt) : null,
        essential: dto.essential ?? false,
        lastUsedAt: dto.lastUsedAt ? new Date(dto.lastUsedAt) : new Date(),
        category: dto.category,
      },
    });
  }

  async updateSubscription(workspaceId: string, id: string, dto: UpdateSubscriptionDto) {
    await this.ensureSubscription(workspaceId, id);
    const data: Prisma.SubscriptionUpdateInput = {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
      ...(dto.billingCycle !== undefined ? { billingCycle: dto.billingCycle } : {}),
      ...(dto.nextChargeAt !== undefined
        ? { nextChargeAt: dto.nextChargeAt ? new Date(dto.nextChargeAt) : null }
        : {}),
      ...(dto.essential !== undefined ? { essential: dto.essential } : {}),
      ...(dto.lastUsedAt !== undefined
        ? { lastUsedAt: dto.lastUsedAt ? new Date(dto.lastUsedAt) : null }
        : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
    };
    return this.prisma.subscription.update({ where: { id }, data });
  }

  async markUsed(workspaceId: string, id: string) {
    await this.ensureSubscription(workspaceId, id);
    return this.prisma.subscription.update({
      where: { id },
      data: { lastUsedAt: new Date() },
    });
  }

  async cancelSubscription(workspaceId: string, id: string) {
    await this.ensureSubscription(workspaceId, id);
    return this.prisma.subscription.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  async removeExpense(workspaceId: string, id: string) {
    const expense = await this.prisma.expense.findFirst({ where: { id, workspaceId } });
    if (!expense) throw new NotFoundException('Gasto não encontrado.');
    await this.prisma.expense.delete({ where: { id } });
    return { ok: true };
  }

  async removeIncome(workspaceId: string, id: string) {
    const income = await this.prisma.income.findFirst({ where: { id, workspaceId } });
    if (!income) throw new NotFoundException('Receita não encontrada.');
    await this.prisma.income.delete({ where: { id } });
    return { ok: true };
  }

  private async ensureSubscription(workspaceId: string, id: string) {
    const subscription = await this.prisma.subscription.findFirst({ where: { id, workspaceId } });
    if (!subscription) throw new NotFoundException('Assinatura não encontrada.');
    return subscription;
  }
}
