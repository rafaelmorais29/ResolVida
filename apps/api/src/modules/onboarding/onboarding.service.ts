import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.module';
import { BriefingsService } from '../briefings/briefings.service';
import { LifeDataService } from '../intelligence/life-data.service';
import { CompleteOnboardingDto } from './onboarding.dto';

const horizonMonths: Record<string, number> = {
  '6m': 6,
  '1y': 12,
  '3y': 36,
  '5y': 60,
  '10y': 120,
};

@Injectable()
export class OnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifeData: LifeDataService,
    private readonly briefings: BriefingsService,
  ) {}

  async complete(workspaceId: string, userId: string, dto: CompleteOnboardingDto) {
    const firstName = dto.name.trim().split(/\s+/)[0] ?? dto.name;
    const horizon = dto.goalHorizon ?? '1y';
    const targetDate = new Date();
    targetDate.setMonth(targetDate.getMonth() + (horizonMonths[horizon] ?? 12));

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { name: dto.name.trim() },
      });
      await tx.workspace.update({
        where: { id: workspaceId },
        data: {
          name: `Vida de ${firstName}`,
          currency: dto.currency ?? 'BRL',
        },
      });
      await tx.lifeProfile.upsert({
        where: { workspaceId },
        update: {
          headline: this.headlineFor(dto),
          biggestConcern: dto.biggestConcern,
          primaryGoal: dto.primaryGoal,
          goalHorizon: horizon,
          dreams: dto.dreams ?? [],
          monthlyIncome: dto.monthlyIncome,
          hasDebt: dto.hasDebt,
          debtAmount: dto.hasDebt ? dto.debtAmount ?? 0 : 0,
          savingsGoal: dto.savingsGoal ?? 0,
          emergencyFund: 0,
          riskTolerance: dto.riskTolerance ?? 'MODERATE',
          sleepTarget: dto.sleepTarget ?? '23:00',
          workStart: dto.workStart ?? '09:00',
          workEnd: dto.workEnd ?? '18:00',
          onboardingCompleted: true,
          rawAnswers: dto as unknown as object,
        },
        create: {
          workspaceId,
          headline: this.headlineFor(dto),
          biggestConcern: dto.biggestConcern,
          primaryGoal: dto.primaryGoal,
          goalHorizon: horizon,
          dreams: dto.dreams ?? [],
          monthlyIncome: dto.monthlyIncome,
          hasDebt: dto.hasDebt,
          debtAmount: dto.hasDebt ? dto.debtAmount ?? 0 : 0,
          savingsGoal: dto.savingsGoal ?? 0,
          riskTolerance: dto.riskTolerance ?? 'MODERATE',
          sleepTarget: dto.sleepTarget ?? '23:00',
          workStart: dto.workStart ?? '09:00',
          workEnd: dto.workEnd ?? '18:00',
          onboardingCompleted: true,
          rawAnswers: dto as unknown as object,
        },
      });

      const existingGoal = await tx.goal.findFirst({ where: { workspaceId, status: 'ACTIVE' } });
      if (!existingGoal) {
        await tx.goal.create({
          data: {
            workspaceId,
            title: dto.primaryGoal.slice(0, 180),
            description: `Meta criada a partir do seu objetivo principal no onboarding.`,
            why: dto.biggestConcern,
            status: 'ACTIVE',
            priority: 'HIGH',
            targetDate,
            category: 'PERSONAL',
          },
        });
      }

      const sleepHabit = await tx.habit.findFirst({
        where: { workspaceId, title: { contains: 'Dormir', mode: 'insensitive' } },
      });
      if (!sleepHabit) {
        await tx.habit.create({
          data: {
            workspaceId,
            title: `Dormir antes das ${dto.sleepTarget ?? '23:00'}`,
            frequency: 'DAILY',
            targetPerWeek: 7,
            color: '#B9A2D0',
            icon: 'moon',
          },
        });
      }
    });

    // O primeiro "Seu Dia" já nasce pronto. A IA só enriquece; nunca bloqueia.
    await this.briefings.refresh(workspaceId, true).catch(() => undefined);
    const profile = await this.lifeData.profileView(workspaceId);
    return { profile, next: '/hoje' };
  }

  private headlineFor(dto: CompleteOnboardingDto) {
    const concern = dto.biggestConcern.toLowerCase();
    if (/dinheiro|dívida|divida|financ|conta/.test(concern))
      return 'Construindo liberdade financeira com decisões simples e consistentes.';
    if (/tempo|sobrecarga|ansied|estresse/.test(concern))
      return 'Trocando urgência constante por direção e espaço para o que importa.';
    if (/carreira|trabalho|negócio|negocio/.test(concern))
      return 'Construindo uma carreira com intenção, não apenas velocidade.';
    return `Transformando "${dto.primaryGoal.slice(0, 90)}" em um plano que cabe na vida real.`;
  }
}
