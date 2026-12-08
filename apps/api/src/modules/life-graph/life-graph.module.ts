import { Module } from '@nestjs/common';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { LifeGraphController } from './life-graph.controller';

@Module({
  imports: [IntelligenceModule],
  controllers: [LifeGraphController],
})
export class LifeGraphModule {}
