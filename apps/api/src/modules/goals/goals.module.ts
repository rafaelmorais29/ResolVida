import { Module } from '@nestjs/common';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { GoalsController } from './goals.controller';
import { GoalsService } from './goals.service';

@Module({
  imports: [IntelligenceModule],
  controllers: [GoalsController],
  providers: [GoalsService],
})
export class GoalsModule {}
