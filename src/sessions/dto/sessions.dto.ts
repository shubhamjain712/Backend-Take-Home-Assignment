import { IsString, IsOptional, IsNotEmpty, IsObject } from 'class-validator';

export class CreateSessionDto {
  @IsString()
  @IsNotEmpty({ message: 'sessionId is required' })
  sessionId!: string;

  @IsString()
  @IsNotEmpty({ message: 'language is required' })
  language!: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class SessionResponseDto {
  sessionId!: string;
  status!: string;
  language!: string;
  startedAt!: Date;
  endedAt!: Date | null;
  metadata?: Record<string, any>;
}
