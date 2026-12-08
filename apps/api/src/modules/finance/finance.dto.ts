import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BILLING_CYCLES } from './finance.constants';

export class CreateExpenseDto {
  @IsString()
  @MaxLength(180)
  description!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsString()
  @MaxLength(40)
  category!: string;

  @IsOptional()
  @IsDateString()
  occurredAt?: string;

  @IsOptional()
  @IsBoolean()
  essential?: boolean;

  @IsOptional()
  @IsUUID()
  subscriptionId?: string | null;
}

export class CreateIncomeDto {
  @IsString()
  @MaxLength(180)
  description!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsString()
  @MaxLength(60)
  source!: string;

  @IsOptional()
  @IsBoolean()
  recurring?: boolean;

  @IsOptional()
  @IsDateString()
  receivedAt?: string;
}

export class CreateSubscriptionDto {
  @IsString()
  @MaxLength(120)
  name!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsOptional()
  @IsIn(BILLING_CYCLES)
  billingCycle?: 'MONTHLY' | 'YEARLY' | 'WEEKLY';

  @IsOptional()
  @IsDateString()
  nextChargeAt?: string | null;

  @IsOptional()
  @IsBoolean()
  essential?: boolean;

  @IsOptional()
  @IsDateString()
  lastUsedAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  category?: string;
}

export class UpdateSubscriptionDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount?: number;

  @IsOptional()
  @IsIn(BILLING_CYCLES)
  billingCycle?: 'MONTHLY' | 'YEARLY' | 'WEEKLY';

  @IsOptional()
  @IsDateString()
  nextChargeAt?: string | null;

  @IsOptional()
  @IsBoolean()
  essential?: boolean;

  @IsOptional()
  @IsDateString()
  lastUsedAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  category?: string;
}
