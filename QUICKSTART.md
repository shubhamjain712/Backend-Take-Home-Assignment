# Quick Start

## Installation & Running

```bash
# Install dependencies
npm install

# Build (TypeScript → JavaScript)
npm run build

# Run server
npm start
```

The server starts on `http://localhost:3000`.

For development with auto-reload:
```bash
npm run dev
```

## MongoDB Setup

**Local development** (using Docker):
```bash
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_DATABASE=conversation-service \
  mongo:latest
```

**Environment variables** (optional, create `.env`):
```
MONGODB_URI=mongodb://localhost:27017/conversation-service
PORT=3000
```

## Testing the API

```bash
# Create session
curl -X POST http://localhost:3000/sessions \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "test-123",
    "language": "en-US",
    "metadata": {"source": "test"}
  }'

# Add event
curl -X POST http://localhost:3000/sessions/test-123/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventId": "evt-1",
    "type": "user_speech",
    "payload": {"text": "hello", "confidence": 0.95}
  }'

# Get session + events
curl http://localhost:3000/sessions/test-123

# Complete session
curl -X POST http://localhost:3000/sessions/test-123/complete
```

## Key Files

- **[README.md](./README.md)** - API documentation & setup
- **[DESIGN.md](./DESIGN.md)** - Architecture & concurrency strategy
- **[src/sessions/sessions.controller.ts](./src/sessions/sessions.controller.ts)** - HTTP endpoints
- **[src/sessions/sessions.service.ts](./src/sessions/sessions.service.ts)** - Business logic
- **[src/sessions/sessions.repository.ts](./src/sessions/sessions.repository.ts)** - Database access

## Architecture Highlights

✅ **Idempotent endpoints** - Safe to retry all requests  
✅ **Concurrent-safe** - MongoDB unique indexes + retry logic  
✅ **Clean layers** - Controllers → Services → Repositories → Database  
✅ **Production-ready** - Proper error handling, no shared state  
✅ **Scalable** - Stateless design, horizontal scaling ready  

See [DESIGN.md](./DESIGN.md) for detailed architecture documentation.
