import { IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { HABIT_FREQUENCIES, type HabitFrequency } from '@resolvida/shared';

export class CreateHabitDto {
  @IsString()
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @IsIn(HABIT_FREQUENCIES)
  frequency?: HabitFrequency;

  @IsOptional()
  targetPerWeek?: number;

  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  color?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  icon?: string;
}

export class UpdateHabitDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @IsIn(HABIT_FREQUENCIES)
  frequency?: HabitFrequency;

  @IsOptional()
  targetPerWeek?: number;

  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  color?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  icon?: string;

  @IsOptional()
  active?: boolean;
}
