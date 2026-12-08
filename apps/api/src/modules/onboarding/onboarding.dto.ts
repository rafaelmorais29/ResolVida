import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CompleteOnboardingDto {
  @IsString()
  @MaxLength(80)
  name!: string;

  @IsString()
  @MaxLength(500)
  biggestConcern!: string;

  @IsString()
  @MaxLength(500)
  primaryGoal!: string;

  @IsOptional()
  @IsIn(['6m', '1y', '3y', '5y', '10y'])
  goalHorizon?: '6m' | '1y' | '3y' | '5y' | '10y';

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  monthlyIncome!: number;

  @IsBoolean()
  hasDebt!: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  debtAmount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  savingsGoal?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  dreams?: string[];

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  sleepTarget?: string;

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  workStart?: string;

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  workEnd?: string;

  @IsOptional()
  @IsIn(['CONSERVATIVE', 'MODERATE', 'AGGRESSIVE'])
  riskTolerance?: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';

  @IsOptional()
  @IsIn(['BRL', 'USD', 'EUR'])
  currency?: 'BRL' | 'USD' | 'EUR';
}
