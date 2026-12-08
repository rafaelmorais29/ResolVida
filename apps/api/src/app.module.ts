import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './common/prisma/prisma.module';
import { CacheModule } from './common/cache/cache.module';
import { AuthModule } from './modules/auth/auth.module';
import { AuthGuard } from './modules/auth/auth.guard';
import { UsersModule } from './modules/users/users.module';
import { OnboardingModule } from './modules/onboarding/onboarding.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { GoalsModule } from './modules/goals/goals.module';
import { HabitsModule } from './modules/habits/habits.module';
import { FinanceModule } from './modules/finance/finance.module';
import { CalendarModule } from './modules/calendar/calendar.module';
import { InsightsModule } from './modules/insights/insights.module';
import { BriefingsModule } from './modules/briefings/briefings.module';
import { LifeGraphModule } from './modules/life-graph/life-graph.module';
import { AiModule } from './modules/ai/ai.module';
import { HealthModule } from './modules/health/health.module';
import { BillingModule } from './modules/billing/billing.module';
import { validateEnv } from './config/env.validation';
import { ProblemsModule } from './modules/problems/problems.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnv,
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 60_000, limit: 120 },
      { name: 'long', ttl: 3_600_000, limit: 2_000 },
    ]),
    PrismaModule,
    CacheModule,
    AuthModule,
    UsersModule,
    OnboardingModule,
    DashboardModule,
    TasksModule,
    GoalsModule,
    HabitsModule,
    FinanceModule,
    CalendarModule,
    InsightsModule,
    BriefingsModule,
    LifeGraphModule,
    AiModule,
    ProblemsModule,
    HealthModule,
    BillingModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
  ],
})
export class AppModule {}
