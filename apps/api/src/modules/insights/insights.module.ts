import { Module } from '@nestjs/common';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { InsightsController } from './insights.controller';
import { InsightsService } from './insights.service';

@Module({
  imports: [IntelligenceModule],
  controllers: [InsightsController],
  providers: [InsightsService],
})
export class InsightsModule {}
