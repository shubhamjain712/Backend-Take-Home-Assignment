# Conversation Session Service

Voice AI platform backend service for managing conversation sessions and events.

## Setup

### Prerequisites
- Node.js 18+
- MongoDB 5.0+

### Installation

```bash
npm install
```

### Environment

Create a `.env` file (optional):
```
MONGODB_URI=mongodb://localhost:27017/conversation-service
PORT=3000
```

If `.env` is not provided, defaults are:
- MongoDB: `mongodb://localhost:27017/conversation-service`
- Port: `3000`

## Running

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

The server will start on `http://localhost:3000`.

## API Endpoints

### Create Session
```
POST /sessions
Content-Type: application/json

{
  "sessionId": "session-123",
  "language": "en-US",
  "metadata": { "key": "value" }
}
```

**Response:** `200 OK` or `409 Conflict` if session already exists (will still return existing session)

```json
{
  "sessionId": "session-123",
  "status": "initiated",
  "language": "en-US",
  "startedAt": "2026-01-07T10:00:00Z",
  "endedAt": null,
  "metadata": { "key": "value" }
}
```

### Get Session with Events
```
GET /sessions/:sessionId?limit=50&offset=0
```

**Response:** `200 OK`

```json
{
  "session": { ... },
  "events": [ ... ],
  "pagination": {
    "limit": 50,
    "offset": 0,
    "total": 5
  }
}
```

### Add Event
```
POST /sessions/:sessionId/events
Content-Type: application/json

{
  "eventId": "evt-456",
  "type": "user_speech",
  "payload": { "text": "hello", "confidence": 0.95 }
}
```

**Response:** `201 Created` or `200 OK` (if duplicate, returns existing)

```json
{
  "eventId": "evt-456",
  "sessionId": "session-123",
  "type": "user_speech",
  "payload": { "text": "hello", "confidence": 0.95 },
  "timestamp": "2026-01-07T10:00:01Z"
}
```

### Complete Session
```
POST /sessions/:sessionId/complete
```

**Response:** `200 OK`

```json
{
  "sessionId": "session-123",
  "status": "completed",
  "language": "en-US",
  "startedAt": "2026-01-07T10:00:00Z",
  "endedAt": "2026-01-07T10:05:00Z",
  "metadata": { "key": "value" }
}
```

## Error Handling

All endpoints return appropriate HTTP status codes:
- `200 OK` - Success
- `201 Created` - Resource created (when applicable)
- `400 Bad Request` - Invalid input
- `404 Not Found` - Session or resource not found
- `409 Conflict` - Conflict (e.g., duplicate session ID during creation)
- `500 Internal Server Error` - Server error

Error response format:
```json
{
  "statusCode": 404,
  "message": "Session not found",
  "error": "Not Found"
}
```

## Assumptions

1. **No Authentication**: API is unsecured. Implement authentication at reverse proxy or application level in production.

2. **MongoDB Connection**: Assumes MongoDB is running. Use `MONGODB_URI` env var to connect to remote instances.

3. **Idempotency**: Session creation and event addition are idempotent:
   - Creating a session twice with same `sessionId` returns the existing session
   - Adding an event twice with same `eventId` returns the existing event
   - Completing a session twice is safe (only updates if not already completed)

4. **No Request Validation**: Input DTOs use TypeScript interfaces. Add class-validator for stricter validation in production.

5. **No Authorization**: All sessions are accessible to anyone. Implement access controls as needed.

6. **Pagination**: Uses simple limit/offset. For large datasets, consider cursor-based pagination.

## Architecture

```
src/
├── sessions/
│   ├── sessions.controller.ts    - HTTP endpoints
│   ├── sessions.service.ts       - Business logic
│   ├── sessions.repository.ts    - Database access
│   ├── sessions.schema.ts        - MongoDB schema
│   ├── sessions.module.ts        - NestJS module
│   └── dto/
│       └── sessions.dto.ts       - Request/response DTOs
├── events/
│   ├── events.service.ts         - Business logic
│   ├── events.repository.ts      - Database access
│   ├── events.schema.ts          - MongoDB schema
│   └── dto/
│       └── events.dto.ts         - Request/response DTOs
├── app.module.ts                 - Root module
└── main.ts                       - Application entry point
```

See [DESIGN.md](./DESIGN.md) for architectural decisions and concurrency details.
