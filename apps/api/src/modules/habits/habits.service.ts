import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PLAN_LIMITS, type Plan } from '@resolvida/shared';
import { PrismaService } from '../../common/prisma/prisma.module';
import { CreateHabitDto, UpdateHabitDto } from './habit.dto';

const isoDateKey = (date: Date) => date.toISOString().slice(0, 10);
const localDateKey = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
const dateFromKey = (key: string) => new Date(`${key}T00:00:00.000Z`);
const addDaysKey = (key: string, days: number) => {
  const date = dateFromKey(key);
  date.setUTCDate(date.getUTCDate() + days);
  return isoDateKey(date);
};

@Injectable()
export class HabitsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(workspaceId: string) {
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { timezone: true },
    });
    const todayKey = localDateKey(new Date(), workspace?.timezone ?? 'America/Sao_Paulo');
    const habits = await this.prisma.habit.findMany({
      where: { workspaceId },
      include: {
        logs: {
          where: { date: { gte: new Date(Date.now() - 60 * 86_400_000) } },
          orderBy: { date: 'desc' },
        },
      },
      orderBy: [{ active: 'desc' }, { createdAt: 'asc' }],
    });
    return habits.map((habit) => this.view(habit, todayKey));
  }

  async create(workspaceId: string, plan: Plan, dto: CreateHabitDto) {
    const active = await this.prisma.habit.count({ where: { workspaceId, active: true } });
    const limit = PLAN_LIMITS[plan]?.activeHabits ?? PLAN_LIMITS.FREE.activeHabits;
    if (active >= limit) {
      throw new ForbiddenException({
        message: `Seu plano ${plan} permite ${limit} hábitos ativos. Arquive um hábito para criar outro.`,
        code: 'PLAN_LIMIT',
        upgradeTo: plan === 'FREE' ? 'PRO' : 'ELITE',
      });
    }
    const habit = await this.prisma.habit.create({
      data: {
        workspaceId,
        title: dto.title,
        frequency: dto.frequency ?? 'DAILY',
        targetPerWeek: dto.targetPerWeek ?? 7,
        color: dto.color ?? '#C6A87C',
        icon: dto.icon,
      },
      include: { logs: true },
    });
    return this.view(habit, localDateKey(new Date(), 'America/Sao_Paulo'));
  }

  async update(workspaceId: string, id: string, dto: UpdateHabitDto) {
    await this.ensure(workspaceId, id);
    const habit = await this.prisma.habit.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.frequency !== undefined ? { frequency: dto.frequency } : {}),
        ...(dto.targetPerWeek !== undefined ? { targetPerWeek: dto.targetPerWeek } : {}),
        ...(dto.color !== undefined ? { color: dto.color } : {}),
        ...(dto.icon !== undefined ? { icon: dto.icon } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
      },
      include: { logs: { orderBy: { date: 'desc' }, take: 60 } },
    });
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { timezone: true },
    });
    return this.view(habit, localDateKey(new Date(), workspace?.timezone ?? 'America/Sao_Paulo'));
  }

  async check(workspaceId: string, id: string) {
    await this.ensure(workspaceId, id);
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { timezone: true },
    });
    const todayKey = localDateKey(new Date(), workspace?.timezone ?? 'America/Sao_Paulo');
    await this.prisma.habitLog.upsert({
      where: { habitId_date: { habitId: id, date: dateFromKey(todayKey) } },
      update: { completed: true },
      create: { workspaceId, habitId: id, date: dateFromKey(todayKey), completed: true },
    });
    const habit = await this.prisma.habit.findUniqueOrThrow({
      where: { id },
      include: { logs: { orderBy: { date: 'desc' }, take: 60 } },
    });
    return this.view(habit, todayKey);
  }

  async uncheck(workspaceId: string, id: string) {
    await this.ensure(workspaceId, id);
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { timezone: true },
    });
    const todayKey = localDateKey(new Date(), workspace?.timezone ?? 'America/Sao_Paulo');
    await this.prisma.habitLog
      .delete({ where: { habitId_date: { habitId: id, date: dateFromKey(todayKey) } } })
      .catch(() => undefined);
    const habit = await this.prisma.habit.findUniqueOrThrow({
      where: { id },
      include: { logs: { orderBy: { date: 'desc' }, take: 60 } },
    });
    return this.view(habit, todayKey);
  }

  async remove(workspaceId: string, id: string) {
    await this.ensure(workspaceId, id);
    await this.prisma.habit.update({ where: { id }, data: { active: false } });
    return { ok: true };
  }

  private view(
    habit: {
      id: string;
      title: string;
      color: string;
      icon: string | null;
      frequency: string;
      targetPerWeek: number;
      active: boolean;
      createdAt: Date;
      logs: Array<{ date: Date; completed: boolean }>;
    },
    todayKey: string,
  ) {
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
      icon: habit.icon,
      frequency: habit.frequency,
      targetPerWeek: habit.targetPerWeek,
      active: habit.active,
      checkedToday: completedKeys.has(todayKey),
      streak,
      last30Days: Array.from({ length: 30 }, (_, index) => {
        const key = addDaysKey(todayKey, -29 + index);
        return { date: key, completed: completedKeys.has(key) };
      }),
    };
  }

  private async ensure(workspaceId: string, id: string) {
    const habit = await this.prisma.habit.findFirst({ where: { id, workspaceId } });
    if (!habit) throw new NotFoundException('Hábito não encontrado.');
    return habit;
  }
}
