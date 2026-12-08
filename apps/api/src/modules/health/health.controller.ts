import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../common/prisma/prisma.module';
import { Public } from '../auth/current-user.decorator';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Liveness e readiness' })
  async health() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        service: 'resolvida-api',
        version: process.env.npm_package_version ?? '0.1.0',
        database: 'up',
        timestamp: new Date().toISOString(),
        uptime: Math.round(process.uptime()),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'degraded',
        database: 'down',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
