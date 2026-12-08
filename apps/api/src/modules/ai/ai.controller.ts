import { Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AgentId } from '@resolvida/shared';
import { CurrentWorkspace } from '../auth/current-user.decorator';
import { AgentsService } from './agents.service';

@ApiTags('Intelligence')
@Controller('ai')
export class AiController {
  constructor(private readonly agents: AgentsService) {}

  @Get('agents')
  @ApiOperation({ summary: 'Lista o conselho interno de agentes' })
  list(@CurrentWorkspace() workspaceId: string) {
    return this.agents.list(workspaceId);
  }

  @Get('agents/:agent')
  @ApiOperation({ summary: 'Leitura determinística de um agente sobre o Life Graph' })
  get(@CurrentWorkspace() workspaceId: string, @Param('agent') agent: string) {
    return this.agents.run(workspaceId, agent.toUpperCase() as AgentId, false);
  }

  @Post('agents/:agent/run')
  @ApiOperation({ summary: 'Executa um agente com IA avançada sobre o Life Graph' })
  run(@CurrentWorkspace() workspaceId: string, @Param('agent') agent: string) {
    return this.agents.run(workspaceId, agent.toUpperCase() as AgentId, true);
  }
}
