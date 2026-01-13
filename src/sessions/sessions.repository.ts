import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ConversationSession, ConversationSessionDocument } from './sessions.schema';
import { CreateSessionDto } from './dto/sessions.dto';

@Injectable()
export class SessionsRepository {
  constructor(
    @InjectModel(ConversationSession.name)
    private model: Model<ConversationSessionDocument>,
  ) {}

  async upsert(dto: CreateSessionDto): Promise<ConversationSessionDocument> {
    const result = await this.model.findOneAndUpdate(
      { sessionId: dto.sessionId },
      {
        $setOnInsert: {
          sessionId: dto.sessionId,
          language: dto.language,
          status: 'initiated',
          startedAt: new Date(),
          endedAt: null,
          metadata: dto.metadata || {},
        },
      },
      { upsert: true, new: true },
    );
    return result;
  }

  async findById(sessionId: string): Promise<ConversationSessionDocument | null> {
    return this.model.findOne({ sessionId });
  }

  async updateStatus(
    sessionId: string,
    status: string,
    endedAt?: Date,
  ): Promise<ConversationSessionDocument | null> {
    const updateData: any = { status };
    if (endedAt) {
      updateData.endedAt = endedAt;
    }
    return this.model.findOneAndUpdate({ sessionId }, updateData, { new: true });
  }
}
