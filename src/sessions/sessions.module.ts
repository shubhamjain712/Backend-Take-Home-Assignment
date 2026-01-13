import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionsController } from './sessions.controller';
import { SessionsService } from './sessions.service';
import { SessionsRepository } from './sessions.repository';
import { ConversationSession, ConversationSessionSchema } from './sessions.schema';
import { EventsService } from '../events/events.service';
import { EventsRepository } from '../events/events.repository';
import { ConversationEvent, ConversationEventSchema } from '../events/events.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: ConversationSession.name,
        schema: ConversationSessionSchema,
      },
      {
        name: ConversationEvent.name,
        schema: ConversationEventSchema,
      },
    ]),
  ],
  controllers: [SessionsController],
  providers: [SessionsService, SessionsRepository, EventsService, EventsRepository],
})
export class SessionsModule {}
