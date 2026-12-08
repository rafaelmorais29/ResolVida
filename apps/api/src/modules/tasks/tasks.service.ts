import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PLAN_LIMITS, type Plan, type TaskStatus } from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { CreateTaskDto, UpdateTaskDto } from './task.dto';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(workspaceId: string, status?: string) {
    const validStatus = ['TODO', 'IN_PROGRESS', 'DONE', 'ARCHIVED'].includes(status ?? '')
      ? (status as TaskStatus)
      : undefined;
    return this.prisma.task.findMany({
      where: {
        workspaceId,
        ...(validStatus ? { status: validStatus } : { status: { not: 'ARCHIVED' } }),
      },
      orderBy: [{ status: 'asc' }, { dueAt: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
      take: 250,
    });
  }

  async create(
    workspaceId: string,
    userId: string,
    plan: Plan,
    dto: CreateTaskDto,
    client: Prisma.TransactionClient = this.prisma,
    source = 'manual',
  ) {
    const active = await client.task.count({
      where: { workspaceId, status: { notIn: ['DONE', 'ARCHIVED'] } },
    });
    const limit = PLAN_LIMITS[plan]?.activeTasks ?? PLAN_LIMITS.FREE.activeTasks;
    if (active >= limit) {
      throw new ForbiddenException({
        message: `Seu plano ${plan} permite ${limit} tarefas ativas. Conclua ou arquive uma tarefa para criar outra.`,
        code: 'PLAN_LIMIT',
        upgradeTo: plan === 'FREE' ? 'PRO' : 'ELITE',
      });
    }
    return client.task.create({
      data: {
        workspaceId,
        createdById: userId,
        title: dto.title,
        description: dto.description,
        priority: dto.priority ?? 'MEDIUM',
        impact: dto.impact ?? 3,
        estimatedMinutes: dto.estimatedMinutes,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        category: dto.category,
        source,
      },
    });
  }

  async update(workspaceId: string, id: string, dto: UpdateTaskDto) {
    await this.ensure(workspaceId, id);
    const data: Prisma.TaskUpdateInput = {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.impact !== undefined ? { impact: dto.impact } : {}),
      ...(dto.estimatedMinutes !== undefined ? { estimatedMinutes: dto.estimatedMinutes } : {}),
      ...(dto.dueAt !== undefined ? { dueAt: dto.dueAt ? new Date(dto.dueAt) : null } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
    };
    if (dto.status === 'DONE') data.completedAt = new Date();
    if (dto.status && dto.status !== 'DONE') data.completedAt = null;
    return this.prisma.task.update({ where: { id }, data });
  }

  async toggle(workspaceId: string, id: string) {
    const task = await this.ensure(workspaceId, id);
    const done = task.status !== 'DONE';
    return this.prisma.task.update({
      where: { id },
      data: {
        status: done ? 'DONE' : 'TODO',
        completedAt: done ? new Date() : null,
      },
    });
  }

  async remove(workspaceId: string, id: string) {
    await this.ensure(workspaceId, id);
    await this.prisma.task.update({ where: { id }, data: { status: 'ARCHIVED' } });
    return { ok: true };
  }

  private async ensure(workspaceId: string, id: string) {
    const task = await this.prisma.task.findFirst({ where: { id, workspaceId } });
    if (!task) throw new NotFoundException('Tarefa não encontrada.');
    return task;
  }
}
