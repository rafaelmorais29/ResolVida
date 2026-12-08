import { Module } from '@nestjs/common';
import { IntelligenceModule } from '../intelligence/intelligence.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [IntelligenceModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
