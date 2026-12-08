import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { verifyPassword } from '../../common/password';
import { PrismaService } from '../../common/prisma/prisma.module';
import { LifeDataService } from '../intelligence/life-data.service';
import { DeleteAccountDto, UpdateProfileDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifeData: LifeDataService,
  ) {}

  async me(workspaceId: string, userId: string) {
    const [profile, user, workspace, score] = await Promise.all([
      this.lifeData.profileView(workspaceId),
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.workspace.findUnique({
        where: { id: workspaceId },
        include: { members: { include: { user: true } } },
      }),
      this.prisma.lifeScore.findFirst({
        where: { workspaceId },
        orderBy: { date: 'desc' },
      }),
    ]);
    if (!user || !workspace) throw new NotFoundException('Perfil não encontrado.');
    return {
      profile,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        timezone: user.timezone,
        locale: user.locale,
        hasPassword: Boolean(user.passwordHash),
        createdAt: user.createdAt,
      },
      workspace: {
        id: workspace.id,
        name: workspace.name,
        plan: workspace.plan,
        role: workspace.members.find((member) => member.userId === userId)?.role ?? 'MEMBER',
        members: workspace.members.map((member) => ({
          id: member.user.id,
          name: member.user.name,
          email: member.user.email,
          role: member.role,
        })),
      },
      score: score
        ? {
            life: score.life,
            financial: score.financial,
            productivity: score.productivity,
            focus: score.focus,
            goalProgress: score.goalProgress,
            consistency: score.consistency,
            date: score.date,
          }
        : null,
    };
  }

  async update(workspaceId: string, userId: string, dto: UpdateProfileDto) {
    await this.prisma.$transaction(async (tx) => {
      if (dto.name || dto.timezone || dto.locale) {
        await tx.user.update({
          where: { id: userId },
          data: {
            ...(dto.name ? { name: dto.name } : {}),
            ...(dto.timezone ? { timezone: dto.timezone } : {}),
            ...(dto.locale ? { locale: dto.locale } : {}),
          },
        });
      }
      const profileFields = {
        ...(dto.headline !== undefined ? { headline: dto.headline } : {}),
        ...(dto.biggestConcern !== undefined ? { biggestConcern: dto.biggestConcern } : {}),
        ...(dto.primaryGoal !== undefined ? { primaryGoal: dto.primaryGoal } : {}),
        ...(dto.dreams !== undefined ? { dreams: dto.dreams } : {}),
        ...(dto.monthlyIncome !== undefined ? { monthlyIncome: dto.monthlyIncome } : {}),
        ...(dto.hasDebt !== undefined ? { hasDebt: dto.hasDebt } : {}),
        ...(dto.debtAmount !== undefined ? { debtAmount: dto.debtAmount } : {}),
        ...(dto.emergencyFund !== undefined ? { emergencyFund: dto.emergencyFund } : {}),
        ...(dto.savingsGoal !== undefined ? { savingsGoal: dto.savingsGoal } : {}),
        ...(dto.sleepTarget !== undefined ? { sleepTarget: dto.sleepTarget } : {}),
        ...(dto.workStart !== undefined ? { workStart: dto.workStart } : {}),
        ...(dto.workEnd !== undefined ? { workEnd: dto.workEnd } : {}),
        ...(dto.riskTolerance !== undefined ? { riskTolerance: dto.riskTolerance } : {}),
      };
      if (Object.keys(profileFields).length > 0) {
        await tx.lifeProfile.upsert({
          where: { workspaceId },
          update: profileFields,
          create: { workspaceId, ...profileFields },
        });
      }
    });
    return this.me(workspaceId, userId);
  }

  /**
   * Exportação completa dos dados do titular (LGPD Art. 18, II e V).
   * Inclui todos os workspaces dos quais a pessoa participa, sem segredos
   * (hash de senha, tokens) e sem embeddings internos.
   */
  async exportData(workspaceId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        accounts: { select: { provider: true, createdAt: true } },
        memberships: { include: { workspace: true }, orderBy: { createdAt: 'asc' } },
      },
    });
    if (!user || user.deletedAt) throw new NotFoundException('Usuário não encontrado.');

    const workspaces = await Promise.all(
      user.memberships.map(async (membership) => {
        const id = membership.workspaceId;
        const [
          lifeProfile,
          goals,
          tasks,
          habits,
          events,
          expenses,
          incomes,
          subscriptions,
          notes,
          insights,
          recommendations,
          actionPlans,
          lifeScores,
          briefings,
          snapshots,
          billingEvents,
        ] = await Promise.all([
          this.prisma.lifeProfile.findUnique({ where: { workspaceId: id } }),
          this.prisma.goal.findMany({ where: { workspaceId: id }, orderBy: { createdAt: 'asc' } }),
          this.prisma.task.findMany({ where: { workspaceId: id }, orderBy: { createdAt: 'asc' } }),
          this.prisma.habit.findMany({
            where: { workspaceId: id },
            include: { logs: { orderBy: { date: 'asc' } } },
          }),
          this.prisma.event.findMany({ where: { workspaceId: id }, orderBy: { startsAt: 'asc' } }),
          this.prisma.expense.findMany({ where: { workspaceId: id }, orderBy: { occurredAt: 'asc' } }),
          this.prisma.income.findMany({ where: { workspaceId: id }, orderBy: { receivedAt: 'asc' } }),
          this.prisma.subscription.findMany({ where: { workspaceId: id } }),
          this.prisma.note.findMany({ where: { workspaceId: id } }),
          this.prisma.insight.findMany({ where: { workspaceId: id }, orderBy: { createdAt: 'asc' } }),
          this.prisma.recommendation.findMany({
            where: { workspaceId: id },
            orderBy: { createdAt: 'asc' },
          }),
          this.prisma.actionPlan.findMany({ where: { workspaceId: id } }),
          this.prisma.lifeScore.findMany({ where: { workspaceId: id }, orderBy: { date: 'asc' } }),
          this.prisma.dailyBriefing.findMany({
            where: { workspaceId: id },
            orderBy: { date: 'asc' },
          }),
          this.prisma.lifeGraphSnapshot.findMany({
            where: { workspaceId: id },
            orderBy: { date: 'asc' },
          }),
          this.prisma.billingEvent.findMany({
            where: { workspaceId: id },
            orderBy: { createdAt: 'asc' },
            select: { id: true, provider: true, type: true, amount: true, currency: true, createdAt: true },
          }),
        ]);

        return {
          id: membership.workspace.id,
          name: membership.workspace.name,
          slug: membership.workspace.slug,
          role: membership.role,
          plan: membership.workspace.plan,
          currency: membership.workspace.currency,
          timezone: membership.workspace.timezone,
          createdAt: membership.workspace.createdAt,
          lifeProfile,
          goals,
          tasks,
          habits,
          events,
          expenses,
          incomes,
          subscriptions,
          notes,
          insights,
          recommendations,
          actionPlans,
          lifeScores,
          dailyBriefings: briefings,
          lifeGraphSnapshots: snapshots,
          billingEvents,
        };
      }),
    );

    const problems = await this.prisma.problem.findMany({
      where: { userId, workspace: { deletedAt: null, members: { some: { userId } } } },
      include: { steps: true, turns: true },
      orderBy: { createdAt: 'asc' },
    });

    return {
      application: 'ResolVida',
      document: 'Exportação de dados pessoais (LGPD)',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      exportedBy: { userId: user.id, email: user.email },
      account: {
        id: user.id,
        name: user.name,
        email: user.email,
        timezone: user.timezone,
        locale: user.locale,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
        loginProviders: user.accounts.map((account) => ({
          provider: account.provider,
          connectedAt: account.createdAt,
        })),
      },
      activeWorkspaceId: workspaceId,
      workspaces,
      problems,
    };
  }

  /**
   * Exclusão definitiva da conta.
   *
   * Workspaces dos quais a pessoa é proprietária são apagados em cascata.
   * Participações em outros workspaces são removidas. Tokens de reset e
   * contas OAuth caem junto com o usuário. Exige confirmação explícita e a
   * senha atual, quando existe.
   */
  async deleteAccount(userId: string, dto: DeleteAccountDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt) throw new NotFoundException('Usuário não encontrado.');

    if (user.passwordHash) {
      if (!dto.password) {
        throw new BadRequestException({
          message: 'Informe sua senha atual para excluir a conta.',
          code: 'PASSWORD_REQUIRED',
        });
      }
      const valid = await verifyPassword(dto.password, user.passwordHash);
      if (!valid) {
        throw new BadRequestException({
          message: 'A senha informada está incorreta.',
          code: 'PASSWORD_INVALID',
        });
      }
    }

    const owned = await this.prisma.workspace.findMany({
      where: { ownerId: userId },
      select: { id: true },
    });

    await this.prisma.$transaction(async (tx) => {
      for (const workspace of owned) {
        await tx.workspace.delete({ where: { id: workspace.id } });
      }
      await tx.workspaceMember.deleteMany({ where: { userId } });
      await tx.user.delete({ where: { id: userId } });
    });

    return { ok: true, deletedWorkspaces: owned.length };
  }
}
