import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ConversationEventDocument = HydratedDocument<ConversationEvent>;

@Schema({ collection: 'events' })
export class ConversationEvent {
  @Prop({ required: true, index: true })
  sessionId!: string;

  @Prop({ required: true })
  eventId!: string;

  @Prop({
    type: String,
    enum: ['user_speech', 'bot_speech', 'system'],
  })
  type!: string;

  @Prop({ required: true, type: Object })
  payload!: Record<string, any>;

  @Prop({ type: Date, default: () => new Date(), index: true })
  timestamp!: Date;
}

export const ConversationEventSchema = SchemaFactory.createForClass(ConversationEvent);

// Compound unique index on sessionId + eventId
ConversationEventSchema.index({ sessionId: 1, eventId: 1 }, { unique: true });

// Index for event ordering
ConversationEventSchema.index({ sessionId: 1, timestamp: 1 });
