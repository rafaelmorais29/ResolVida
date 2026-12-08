import { Module } from '@nestjs/common';
import { LifeDataService } from './life-data.service';

@Module({
  providers: [LifeDataService],
  exports: [LifeDataService],
})
export class IntelligenceModule {}
