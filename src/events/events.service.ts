import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { EventsRepository } from './events.repository';
import { SessionsRepository } from '../sessions/sessions.repository';
import { CreateEventDto, EventResponseDto } from './dto/events.dto';

@Injectable()
export class EventsService {
  constructor(
    private eventsRepository: EventsRepository,
    private sessionsRepository: SessionsRepository,
  ) {}

  async addEvent(
    sessionId: string,
    dto: CreateEventDto,
  ): Promise<EventResponseDto> {
    // Verify session exists
    const session = await this.sessionsRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }

    // Check if event already exists (idempotency)
    const existing = await this.eventsRepository.findBySessionAndEventId(
      sessionId,
      dto.eventId,
    );
    if (existing) {
      return this.mapToResponseDto(existing);
    }

    // Try to create event
    try {
      const event = await this.eventsRepository.create(sessionId, dto);
      return this.mapToResponseDto(event);
    } catch (error: any) {
      // Handle duplicate key error (race condition)
      if (error.code === 11000) {
        const existing = await this.eventsRepository.findBySessionAndEventId(
          sessionId,
          dto.eventId,
        );
        if (existing) {
          return this.mapToResponseDto(existing);
        }
      }
      throw error;
    }
  }

  async getEvents(
    sessionId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<{ events: EventResponseDto[]; total: number }> {
    // Verify session exists
    const session = await this.sessionsRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }

    const [events, total] = await Promise.all([
      this.eventsRepository.findBySessionId(sessionId, limit, offset),
      this.eventsRepository.countBySessionId(sessionId),
    ]);

    return {
      events: events.map((e) => this.mapToResponseDto(e)),
      total,
    };
  }

  private mapToResponseDto(doc: any): EventResponseDto {
    return {
      eventId: doc.eventId,
      sessionId: doc.sessionId,
      type: doc.type,
      payload: doc.payload,
      timestamp: doc.timestamp,
    };
  }
}
