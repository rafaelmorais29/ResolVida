import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { Plan } from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { AiService } from '../ai/ai.service';
import type { SessionUser } from '../auth/current-user.decorator';
import { TasksService } from '../tasks/tasks.service';
import type { CreateProblemDto } from './problem.dto';

const detail = {
  steps: {
    orderBy: { position: 'asc' },
    include: { task: { select: { status: true, completedAt: true } } },
  },
  turns: { orderBy: { position: 'asc' } },
} satisfies Prisma.ProblemInclude;

const MAX_STEPS = 60;

@Injectable()
export class ProblemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly tasks: TasksService,
  ) {}

  get aiAvailable() {
    return this.ai.available;
  }

  list(user: SessionUser) {
    return this.prisma.problem.findMany({
      where: this.owner(user),
      select: { id: true, title: true, category: true, resolvedAt: true },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
    });
  }

  async get(user: SessionUser, id: string) {
    const problem = await this.prisma.problem.findUnique({
      where: { id, ...this.owner(user) },
      include: detail,
    });
    if (!problem) throw new NotFoundException('Problema não encontrado.');
    return problem;
  }

  create(user: SessionUser, dto: CreateProblemDto) {
    return this.prisma.problem.create({ data: { ...this.owner(user), ...dto }, include: detail });
  }

  async setStatus(user: SessionUser, id: string, resolved: boolean) {
    return this.prisma.problem.update({
      where: { id, ...this.owner(user) },
      data: { resolvedAt: resolved ? new Date() : null, revision: { increment: 1 } },
      include: detail,
    });
  }

  async remove(user: SessionUser, id: string) {
    await this.prisma.problem.delete({ where: { id, ...this.owner(user) } });
    return { ok: true };
  }

  async note(user: SessionUser, id: string, message: string) {
    const problem = await this.get(user, id);
    return this.saveRevision(user, problem, {
      turns: { create: { message, position: problem.revision + 1 } },
    });
  }

  async advise(user: SessionUser, id: string) {
    const problem = await this.get(user, id);
    if (problem.resolvedAt)
      throw new ConflictException('Reabra o problema para pedir uma orientação.');
    if (!this.ai.available) {
      throw new ServiceUnavailableException('O assistente de IA está indisponível neste ambiente.');
    }

    const advice = await this.ai.adviseProblem(user.workspaceId, {
      title: problem.title,
      description: problem.description,
      category: problem.category,
      initialNotes: problem.turns
        .filter((turn) => turn.message)
        .slice(0, 2)
        .map((turn) => turn.message),
      recentHistory: problem.turns
        .slice(-10)
        .map(({ message, answer, risk }) => ({ message, answer, risk })),
      plan: problem.steps.slice(0, MAX_STEPS).map(({ title, task, completedAt }) => ({
        title,
        done: task ? task.status === 'DONE' : Boolean(completedAt),
      })),
    });
    if (!advice) {
      throw new ServiceUnavailableException(
        'A IA não gerou uma orientação agora. Tente novamente mais tarde.',
      );
    }

    const existing = new Set(problem.steps.map((step) => step.title.toLocaleLowerCase('pt-BR')));
    const additions = [];
    for (const step of advice.steps) {
      const key = step.title.toLocaleLowerCase('pt-BR');
      if (existing.has(key) || problem.steps.length + additions.length >= MAX_STEPS) continue;
      existing.add(key);
      additions.push({ ...step, position: (problem.revision + 1) * 10 + additions.length });
    }

    return this.saveRevision(user, problem, {
      category: advice.category,
      turns: {
        create: { answer: advice.answer, risk: advice.risk, position: problem.revision + 1 },
      },
      steps: { create: additions },
    });
  }

  async addStep(user: SessionUser, id: string, title: string) {
    const problem = await this.get(user, id);
    if (problem.steps.length >= MAX_STEPS)
      throw new ConflictException('Este plano já tem 60 etapas.');
    return this.saveRevision(user, problem, {
      steps: { create: { title, position: (problem.revision + 1) * 10 } },
    });
  }

  async setStepStatus(user: SessionUser, id: string, stepId: string, done: boolean) {
    const problem = await this.get(user, id);
    const step = problem.steps.find((entry) => entry.id === stepId);
    if (!step) throw new NotFoundException('Etapa não encontrada.');
    if (step.taskId) throw new ConflictException('Atualize esta etapa em Prioridades.');
    return this.saveRevision(user, problem, {
      steps: { update: { where: { id: stepId }, data: { completedAt: done ? new Date() : null } } },
    });
  }

  async removeStep(user: SessionUser, id: string, stepId: string) {
    const problem = await this.get(user, id);
    if (!problem.steps.some((step) => step.id === stepId)) {
      throw new NotFoundException('Etapa não encontrada.');
    }
    return this.saveRevision(user, problem, { steps: { delete: { id: stepId } } });
  }

  async createTask(user: SessionUser, id: string, stepId: string) {
    if (user.role === 'VIEWER')
      throw new ForbiddenException('Seu acesso ao workspace é de leitura.');
    const problem = await this.get(user, id);
    const step = problem.steps.find((entry) => entry.id === stepId);
    if (!step) throw new NotFoundException('Etapa não encontrada.');
    if (step.taskId) return problem;
    if (step.completedAt) throw new ConflictException('Reabra a etapa antes de criar uma tarefa.');

    return this.prisma.$transaction(async (tx) => {
      await this.saveRevision(user, problem, {}, tx);
      const task = await this.tasks.create(
        user.workspaceId,
        user.userId,
        user.plan as Plan,
        {
          title: step.title,
        },
        tx,
        'problem',
      );
      await tx.problemStep.update({ where: { id: stepId }, data: { taskId: task.id } });
      return tx.problem.findUniqueOrThrow({ where: { id }, include: detail });
    });
  }

  private owner(user: SessionUser) {
    return { userId: user.userId, workspaceId: user.workspaceId };
  }

  private async saveRevision(
    user: SessionUser,
    problem: { id: string; revision: number; resolvedAt: Date | null },
    data: Prisma.ProblemUpdateInput,
    client: Prisma.TransactionClient = this.prisma,
  ) {
    if (problem.resolvedAt) throw new ConflictException('Reabra o problema para fazer alterações.');
    try {
      return await client.problem.update({
        where: { id: problem.id, ...this.owner(user), revision: problem.revision },
        data: { ...data, revision: { increment: 1 } },
        include: detail,
      });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2025') {
        throw new ConflictException(
          'O problema foi alterado. Recarregue antes de tentar novamente.',
        );
      }
      throw error;
    }
  }
}
