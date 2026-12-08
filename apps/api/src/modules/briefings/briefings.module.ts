import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { BriefingCron } from './briefing.cron';
import { BriefingsController } from './briefings.controller';
import { BriefingsService } from './briefings.service';

@Module({
  imports: [IntelligenceModule, AiModule],
  controllers: [BriefingsController],
  providers: [BriefingsService, BriefingCron],
  exports: [BriefingsService],
})
export class BriefingsModule {}
