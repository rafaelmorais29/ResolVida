import { Transform } from 'class-transformer';
import { IsIn, IsString, Length } from 'class-validator';

const Trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

export class CreateProblemDto {
  @Trim()
  @IsString()
  @Length(3, 100)
  title!: string;

  @Trim()
  @IsString()
  @Length(10, 4000)
  description!: string;
}

export class ProblemNoteDto {
  @Trim()
  @IsString()
  @Length(1, 2500)
  message!: string;
}

export class ProblemStepDto {
  @Trim()
  @IsString()
  @Length(1, 180)
  title!: string;
}

export class ProblemStatusDto {
  @IsIn(['open', 'resolved'])
  status!: 'open' | 'resolved';
}

export class ProblemStepStatusDto {
  @IsIn(['pending', 'done'])
  status!: 'pending' | 'done';
}
