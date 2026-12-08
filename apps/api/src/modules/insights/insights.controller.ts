import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { CurrentWorkspace } from '../auth/current-user.decorator';
import { InsightsService } from './insights.service';

class StatusDto {
  @IsOptional()
  @IsIn(['NEW', 'SEEN', 'ACTED', 'DISMISSED'])
  status?: 'NEW' | 'SEEN' | 'ACTED' | 'DISMISSED';
}

class RecommendationStatusDto {
  @IsIn(['NEW', 'ACCEPTED', 'DISMISSED', 'DONE'])
  status!: 'NEW' | 'ACCEPTED' | 'DISMISSED' | 'DONE';
}

@ApiTags('Insights')
@Controller('insights')
@UseGuards(WorkspaceWriteGuard)
export class InsightsController {
  constructor(private readonly insights: InsightsService) {}

  @Get()
  @ApiOperation({ summary: 'Insights, recomendações e evolução dos scores' })
  get(@CurrentWorkspace() workspaceId: string) {
    return this.insights.get(workspaceId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Atualiza o estado de um insight' })
  update(
    @CurrentWorkspace() workspaceId: string,
    @Param('id') id: string,
    @Body() dto: StatusDto,
  ) {
    return this.insights.updateInsight(workspaceId, id, dto.status ?? 'SEEN');
  }

  @Patch('recommendations/:id')
  @ApiOperation({ summary: 'Aceita, conclui ou descarta uma recomendação' })
  recommendation(
    @CurrentWorkspace() workspaceId: string,
    @Param('id') id: string,
    @Body() dto: RecommendationStatusDto,
  ) {
    return this.insights.updateRecommendation(workspaceId, id, dto.status);
  }
}
