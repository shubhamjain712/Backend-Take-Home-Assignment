import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  HttpCode,
} from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { CreateSessionDto, SessionResponseDto } from './dto/sessions.dto';
import { EventsService } from '../events/events.service';
import { CreateEventDto, EventResponseDto } from '../events/dto/events.dto';

@Controller('sessions')
export class SessionsController {
  constructor(
    private sessionsService: SessionsService,
    private eventsService: EventsService,
  ) {}

  @Post()
  async createSession(@Body() dto: CreateSessionDto): Promise<SessionResponseDto> {
    return this.sessionsService.createSession(dto);
  }

  @Get(':sessionId')
  async getSession(
    @Param('sessionId') sessionId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ): Promise<any> {
    const session = await this.sessionsService.getSession(sessionId);
    const limitNum = limit ? Math.min(parseInt(limit), 100) : 50;
    const offsetNum = offset ? parseInt(offset) : 0;

    const { events, total } = await this.eventsService.getEvents(
      sessionId,
      limitNum,
      offsetNum,
    );

    return {
      session,
      events,
      pagination: {
        limit: limitNum,
        offset: offsetNum,
        total,
      },
    };
  }

  @Post(':sessionId/events')
  async addEvent(
    @Param('sessionId') sessionId: string,
    @Body() dto: CreateEventDto,
  ): Promise<EventResponseDto> {
    return this.eventsService.addEvent(sessionId, dto);
  }

  @Post(':sessionId/complete')
  @HttpCode(200)
  async completeSession(
    @Param('sessionId') sessionId: string,
  ): Promise<SessionResponseDto> {
    return this.sessionsService.completeSession(sessionId);
  }
}
