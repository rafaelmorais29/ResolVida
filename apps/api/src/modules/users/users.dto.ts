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

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  headline?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  biggestConcern?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  primaryGoal?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(160, { each: true })
  dreams?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  monthlyIncome?: number;

  @IsOptional()
  @IsBoolean()
  hasDebt?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  debtAmount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  emergencyFund?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  savingsGoal?: number;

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
  @IsString()
  @MaxLength(60)
  timezone?: string;

  @IsOptional()
  @IsIn(['pt-BR', 'en-US', 'es-ES'])
  locale?: string;
}

export class DeleteAccountDto {
  @IsIn(['EXCLUIR'])
  confirmation!: 'EXCLUIR';

  @IsOptional()
  @IsString()
  @MaxLength(128)
  password?: string;
}
