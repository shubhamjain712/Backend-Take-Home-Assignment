import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ConversationSessionDocument = HydratedDocument<ConversationSession>;

@Schema({ collection: 'sessions' })
export class ConversationSession {
  @Prop({ required: true, unique: true, index: true })
  sessionId!: string;

  @Prop({
    type: String,
    enum: ['initiated', 'active', 'completed', 'failed'],
    default: 'initiated',
  })
  status!: string;

  @Prop({ required: true })
  language!: string;

  @Prop({ type: Date, default: () => new Date() })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  endedAt!: Date | null;

  @Prop({ type: Object, default: {} })
  metadata?: Record<string, any>;
}

export const ConversationSessionSchema = SchemaFactory.createForClass(ConversationSession);
