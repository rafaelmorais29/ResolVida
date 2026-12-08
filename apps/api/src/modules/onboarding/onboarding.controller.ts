import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkspaceWriteGuard } from '../auth/workspace-write.guard';
import { CurrentUser, type SessionUser } from '../auth/current-user.decorator';
import { CompleteOnboardingDto } from './onboarding.dto';
import { OnboardingService } from './onboarding.service';

@ApiTags('Onboarding')
@Controller('onboarding')
@UseGuards(WorkspaceWriteGuard)
export class OnboardingController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Post()
  @ApiOperation({ summary: 'Conclui a entrevista inteligente e cria o Life Profile' })
  complete(@CurrentUser() user: SessionUser, @Body() dto: CompleteOnboardingDto) {
    return this.onboarding.complete(user.workspaceId, user.userId, dto);
  }
}
