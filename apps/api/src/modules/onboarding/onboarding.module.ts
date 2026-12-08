import { Module } from '@nestjs/common';
import { BriefingsModule } from '../briefings/briefings.module';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { OnboardingController } from './onboarding.controller';
import { OnboardingService } from './onboarding.service';

@Module({
  imports: [IntelligenceModule, BriefingsModule],
  controllers: [OnboardingController],
  providers: [OnboardingService],
})
export class OnboardingModule {}
