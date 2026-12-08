import { Module } from '@nestjs/common';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';

@Module({
  imports: [IntelligenceModule],
  controllers: [FinanceController],
  providers: [FinanceService],
})
export class FinanceModule {}
