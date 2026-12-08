import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../common/prisma/prisma.module';
import { BriefingsService } from './briefings.service';

/**
 * Em produção, este job apenas enfileira workspaces (BullMQ/Redis) e workers
 * geram os briefings em paralelo. No MVP, processa em lotes pequenos e
 * tolera falhas individuais para nunca bloquear o restante da base.
 */
@Injectable()
export class BriefingCron {
  private readonly logger = new Logger(BriefingCron.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly briefings: BriefingsService,
  ) {}

  @Cron('0 5 * * *', { timeZone: 'America/Sao_Paulo' })
  async generateDaily() {
    if (process.env.BRIEFING_CRON_ENABLED === 'false') return;
    this.logger.log('Iniciando geração diária de briefings');
    const workspaces = await this.prisma.workspace.findMany({
      where: {
        deletedAt: null,
        lifeProfile: { onboardingCompleted: true },
      },
      select: { id: true },
      take: 500,
      orderBy: { createdAt: 'asc' },
    });
    let success = 0;
    for (const workspace of workspaces) {
      try {
        await this.briefings.ensureForWorkspace(workspace.id);
        success += 1;
      } catch (error) {
        this.logger.warn(`Falha no briefing de ${workspace.id}: ${(error as Error).message}`);
      }
    }
    this.logger.log(`Briefings gerados: ${success}/${workspaces.length}`);
  }
}
