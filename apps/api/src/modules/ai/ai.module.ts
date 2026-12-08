import { Module } from '@nestjs/common';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { AgentsService } from './agents.service';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';

@Module({
  imports: [IntelligenceModule],
  controllers: [AiController],
  providers: [AiService, AgentsService],
  exports: [AiService, AgentsService],
})
export class AiModule {}
