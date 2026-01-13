import { IsString, IsNotEmpty, IsEnum, IsObject } from 'class-validator';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty({ message: 'eventId is required' })
  eventId!: string;

  @IsEnum(['user_speech', 'bot_speech', 'system'], {
    message: 'type must be one of: user_speech, bot_speech, system',
  })
  @IsNotEmpty({ message: 'type is required' })
  type!: 'user_speech' | 'bot_speech' | 'system';

  @IsObject()
  @IsNotEmpty({ message: 'payload is required' })
  payload!: Record<string, any>;
}

export class EventResponseDto {
  eventId!: string;
  sessionId!: string;
  type!: string;
  payload!: Record<string, any>;
  timestamp!: Date;
}
