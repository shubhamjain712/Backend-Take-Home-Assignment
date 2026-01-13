import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { SessionsRepository } from './sessions.repository';
import { CreateSessionDto, SessionResponseDto } from './dto/sessions.dto';

@Injectable()
export class SessionsService {
  constructor(private repository: SessionsRepository) {}

  async createSession(dto: CreateSessionDto): Promise<SessionResponseDto> {
    const session = await this.repository.upsert(dto);
    return this.mapToResponseDto(session);
  }

  async getSession(sessionId: string): Promise<SessionResponseDto> {
    const session = await this.repository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }
    return this.mapToResponseDto(session);
  }

  async completeSession(sessionId: string): Promise<SessionResponseDto> {
    const session = await this.repository.findById(sessionId);
    if (!session) {
      throw new NotFoundException(`Session ${sessionId} not found`);
    }

    // Idempotent: only update if not already completed
    if (session.status !== 'completed') {
      await this.repository.updateStatus(sessionId, 'completed', new Date());
    }

    const updated = await this.repository.findById(sessionId);
    return this.mapToResponseDto(updated);
  }

  private mapToResponseDto(doc: any): SessionResponseDto {
    return {
      sessionId: doc.sessionId,
      status: doc.status,
      language: doc.language,
      startedAt: doc.startedAt,
      endedAt: doc.endedAt,
      metadata: doc.metadata,
    };
  }
}
