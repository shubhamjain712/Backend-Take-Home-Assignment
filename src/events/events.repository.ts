import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ConversationEvent, ConversationEventDocument } from './events.schema';
import { CreateEventDto } from './dto/events.dto';

@Injectable()
export class EventsRepository {
  constructor(
    @InjectModel(ConversationEvent.name)
    private model: Model<ConversationEventDocument>,
  ) {}

  async create(
    sessionId: string,
    dto: CreateEventDto,
  ): Promise<ConversationEventDocument> {
    const event = new this.model({
      sessionId,
      eventId: dto.eventId,
      type: dto.type,
      payload: dto.payload,
      timestamp: new Date(),
    });
    return event.save();
  }

  async findBySessionAndEventId(
    sessionId: string,
    eventId: string,
  ): Promise<ConversationEventDocument | null> {
    return this.model.findOne({ sessionId, eventId });
  }

  async findBySessionId(
    sessionId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<ConversationEventDocument[]> {
    return this.model
      .find({ sessionId })
      .sort({ timestamp: 1 })
      .skip(offset)
      .limit(limit);
  }

  async countBySessionId(sessionId: string): Promise<number> {
    return this.model.countDocuments({ sessionId });
  }
}
