import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PLAN_LIMITS, type Plan } from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { LifeDataService } from '../intelligence/life-data.service';
import {
  ContributeGoalDto,
  CreateGoalDto,
  SimulateGoalDto,
  UpdateGoalDto,
} from './goal.dto';

@Injectable()
export class GoalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifeData: LifeDataService,
  ) {}

  async list(workspaceId: string) {
    return this.prisma.goal.findMany({
      where: { workspaceId, status: { not: 'ARCHIVED' } },
      include: {
        actionPlans: {
          where: { status: { in: ['ACTIVE', 'DRAFT'] } },
          orderBy: { createdAt: 'desc' },
          take: 2,
        },
      },
      orderBy: [{ status: 'asc' }, { targetDate: 'asc' }],
      take: 100,
    });
  }

  async create(workspaceId: string, plan: Plan, dto: CreateGoalDto) {
    const active = await this.prisma.goal.count({ where: { workspaceId, status: 'ACTIVE' } });
    const limit = PLAN_LIMITS[plan]?.activeGoals ?? 1;
    if (active >= limit) {
      throw new ForbiddenException({
        message: `Seu plano ${plan} permite ${limit} meta ativa. Conclua uma meta ou evolua seu plano.`,
        code: 'PLAN_LIMIT',
        upgradeTo: plan === 'FREE' ? 'PRO' : 'ELITE',
      });
    }
    return this.prisma.goal.create({
      data: {
        workspaceId,
        title: dto.title,
        description: dto.description,
        why: dto.why,
        priority: dto.priority ?? 'MEDIUM',
        targetAmount: dto.targetAmount,
        currentAmount: dto.currentAmount ?? 0,
        targetDate: dto.targetDate ? new Date(dto.targetDate) : null,
        category: dto.category,
      },
    });
  }

  async update(workspaceId: string, id: string, dto: UpdateGoalDto) {
    await this.ensure(workspaceId, id);
    const data: Prisma.GoalUpdateInput = {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.why !== undefined ? { why: dto.why } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
      ...(dto.targetAmount !== undefined ? { targetAmount: dto.targetAmount } : {}),
      ...(dto.currentAmount !== undefined ? { currentAmount: dto.currentAmount } : {}),
      ...(dto.targetDate !== undefined
        ? { targetDate: dto.targetDate ? new Date(dto.targetDate) : null }
        : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
    };
    if (dto.status === 'ACHIEVED') data.completedAt = new Date();
    return this.prisma.goal.update({ where: { id }, data });
  }

  async contribute(workspaceId: string, id: string, dto: ContributeGoalDto) {
    const goal = await this.ensure(workspaceId, id);
    const current = Number(goal.currentAmount) + dto.amount;
    const target = goal.targetAmount === null ? null : Number(goal.targetAmount);
    const achieved = target !== null && current >= target;
    return this.prisma.goal.update({
      where: { id },
      data: {
        currentAmount: current,
        status: achieved ? 'ACHIEVED' : goal.status,
        completedAt: achieved ? new Date() : goal.completedAt,
      },
    });
  }

  async simulate(workspaceId: string, plan: Plan, id: string, dto: SimulateGoalDto) {
    if (plan !== 'ELITE') {
      throw new ForbiddenException({
        message: 'Simulações de futuro fazem parte do plano Elite.',
        code: 'PLAN_LIMIT',
        upgradeTo: 'ELITE',
      });
    }
    const goal = await this.ensure(workspaceId, id);
    if (goal.targetAmount === null) throw new NotFoundException('Esta meta não tem valor financeiro.');
    const analysis = await this.lifeData.analyze(workspaceId);
    const remaining = Math.max(0, Number(goal.targetAmount) - Number(goal.currentAmount));
    const contribution =
      dto.monthlyContribution ?? Math.max(0, analysis.metrics.monthlySavings);
    const annualRate = (dto.annualRate ?? 10.5) / 100;
    const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
    const acceleratedContribution =
      contribution + analysis.metrics.unusedSubscriptionAnnual / 12;

    const monthsToReach = (monthly: number) => {
      if (remaining <= 0) return 0;
      if (monthly <= 0) return Infinity;
      if (monthlyRate <= 0) return Math.ceil(remaining / monthly);
      return Math.ceil(Math.log(1 + (remaining * monthlyRate) / monthly) / Math.log(1 + monthlyRate));
    };
    const baseMonths = monthsToReach(contribution);
    const acceleratedMonths = monthsToReach(acceleratedContribution);
    const monthsSaved =
      Number.isFinite(baseMonths) && Number.isFinite(acceleratedMonths)
        ? Math.max(0, baseMonths - acceleratedMonths)
        : 0;

    const series: Array<{ month: number; base: number; accelerated: number; target: number }> = [];
    const horizon = Math.min(120, Number.isFinite(acceleratedMonths) ? acceleratedMonths + 6 : 60);
    for (let month = 0; month <= horizon; month += Math.max(1, Math.ceil(horizon / 24))) {
      const projected = (monthly: number) => {
        if (monthlyRate <= 0) return Math.min(remaining, monthly * month);
        return Math.min(
          remaining,
          monthly * ((Math.pow(1 + monthlyRate, month) - 1) / monthlyRate),
        );
      };
      series.push({
        month,
        base: Math.round(projected(contribution)),
        accelerated: Math.round(projected(acceleratedContribution)),
        target: Math.round(remaining),
      });
    }

    const dateAfter = (months: number) => {
      if (!Number.isFinite(months)) return null;
      const date = new Date();
      date.setMonth(date.getMonth() + months);
      return date.toISOString();
    };

    return {
      goal: { id: goal.id, title: goal.title, targetAmount: Number(goal.targetAmount) },
      remaining,
      monthlyContribution: Math.round(contribution * 100) / 100,
      acceleratedContribution: Math.round(acceleratedContribution * 100) / 100,
      annualRate: Math.round(annualRate * 10000) / 100,
      baseMonths: Number.isFinite(baseMonths) ? baseMonths : null,
      acceleratedMonths: Number.isFinite(acceleratedMonths) ? acceleratedMonths : null,
      monthsSaved,
      baseDate: dateAfter(baseMonths),
      acceleratedDate: dateAfter(acceleratedMonths),
      series,
      insight:
        monthsSaved > 0
          ? `Cortar ${analysis.metrics.unusedSubscriptionAnnual > 0 ? 'o desperdício identificado' : 'e manter o aporte'} antecipa esta meta em ${monthsSaved} ${monthsSaved === 1 ? 'mês' : 'meses'}.`
          : 'O aporte atual já está alinhado. A alavanca agora é aumentar renda ou reduzir o custo da meta.',
    };
  }

  async remove(workspaceId: string, id: string) {
    await this.ensure(workspaceId, id);
    await this.prisma.goal.update({ where: { id }, data: { status: 'ARCHIVED' } });
    return { ok: true };
  }

  private async ensure(workspaceId: string, id: string) {
    const goal = await this.prisma.goal.findFirst({ where: { id, workspaceId } });
    if (!goal) throw new NotFoundException('Meta não encontrada.');
    return goal;
  }
}
