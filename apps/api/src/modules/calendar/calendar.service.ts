import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.module';
import { CreateEventDto, UpdateEventDto } from './calendar.dto';

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async list(workspaceId: string, from?: string, to?: string) {
    const start = from ? new Date(from) : new Date(Date.now() - 30 * 86_400_000);
    const end = to ? new Date(to) : new Date(Date.now() + 90 * 86_400_000);
    return this.prisma.event.findMany({
      where: { workspaceId, startsAt: { gte: start }, endsAt: { lte: end } },
      orderBy: { startsAt: 'asc' },
      take: 500,
    });
  }

  async upcoming(workspaceId: string) {
    return this.prisma.event.findMany({
      where: { workspaceId, endsAt: { gte: new Date() } },
      orderBy: { startsAt: 'asc' },
      take: 10,
    });
  }

  async create(workspaceId: string, dto: CreateEventDto) {
    if (new Date(dto.endsAt) <= new Date(dto.startsAt)) {
      throw new NotFoundException('O término do evento precisa ser depois do início.');
    }
    return this.prisma.event.create({
      data: {
        workspaceId,
        title: dto.title,
        description: dto.description,
        startsAt: new Date(dto.startsAt),
        endsAt: new Date(dto.endsAt),
        location: dto.location,
        kind: dto.kind ?? 'MEETING',
        prepNeeded: dto.prepNeeded ?? false,
      },
    });
  }

  async update(workspaceId: string, id: string, dto: UpdateEventDto) {
    const event = await this.ensure(workspaceId, id);
    const startsAt = dto.startsAt ? new Date(dto.startsAt) : event.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : event.endsAt;
    if (endsAt <= startsAt) throw new NotFoundException('O término precisa ser depois do início.');
    const data: Prisma.EventUpdateInput = {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.startsAt !== undefined ? { startsAt } : {}),
      ...(dto.endsAt !== undefined ? { endsAt } : {}),
      ...(dto.location !== undefined ? { location: dto.location } : {}),
      ...(dto.kind !== undefined ? { kind: dto.kind } : {}),
      ...(dto.prepNeeded !== undefined ? { prepNeeded: dto.prepNeeded } : {}),
    };
    return this.prisma.event.update({ where: { id }, data });
  }

  async remove(workspaceId: string, id: string) {
    await this.ensure(workspaceId, id);
    await this.prisma.event.delete({ where: { id } });
    return { ok: true };
  }

  private async ensure(workspaceId: string, id: string) {
    const event = await this.prisma.event.findFirst({ where: { id, workspaceId } });
    if (!event) throw new NotFoundException('Evento não encontrado.');
    return event;
  }
}
