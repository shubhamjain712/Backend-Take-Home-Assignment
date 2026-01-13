# Design Documentation

## Idempotency Strategy

### Session Creation
- **Endpoint**: `POST /sessions`
- **Idempotency**: Guaranteed via MongoDB `upsert` with unique index on `sessionId`
- **Mechanism**: 
  ```
  db.updateOne(
    { sessionId: "..." },
    { $setOnInsert: { sessionId, language, status, ... } },
    { upsert: true, new: true }
  )
  ```
- **Behavior**: Multiple requests with same `sessionId` return the initially created session (no update of existing data)
- **Race Conditions**: Atomic operation at database level. Only one write succeeds; all others see the same result.

### Event Addition
- **Endpoint**: `POST /sessions/:sessionId/events`
- **Idempotency**: Guaranteed via compound unique index on `(sessionId, eventId)`
- **Mechanism**:
  1. Check if event exists (lookup by sessionId + eventId)
  2. If found, return existing event
  3. If not found, attempt insert
  4. If duplicate key error (E11000), retry lookup (race condition occurred)
  5. Return event to client
- **Race Conditions**: 
  - Two concurrent requests with same `eventId` may both try to insert
  - Database rejects second insert with E11000 error
  - Application retries lookup and returns the event that won
  - Both requests see consistent result

### Session Completion
- **Endpoint**: `POST /sessions/:sessionId/complete`
- **Idempotency**: Guaranteed via conditional logic
- **Mechanism**: Only update status if not already 'completed'
- **Behavior**: 
  - First request: Status changes to 'completed', `endedAt` is set
  - Subsequent requests: No update (already completed), but same response returned
  - Same response ensures client-side idempotency

## Concurrency Safety

### MongoDB Indexes
```javascript
// Sessions collection
db.sessions.createIndex({ sessionId: 1 }, { unique: true })

// Events collection
db.events.createIndex({ sessionId: 1, eventId: 1 }, { unique: true })
db.events.createIndex({ sessionId: 1, timestamp: 1 })
```

### Write Guarantees
- **Unique Constraints**: Enforced at database level
- **Atomicity**: Single-document ACID transactions (sufficient for this domain)
- **No Application-Level Locking**: Potential race conditions handled via:
  1. Database constraints (duplicate key errors)
  2. Retry logic (application layer)
  3. Eventual consistency (client-safe responses)

### Read Consistency
- Events returned in `timestamp` ASC order via index
- Eventual consistency model (standard for MongoDB)
- No custom ordering or deduplication needed at application layer

## Scaling Approach (Millions/Day)

### Current Capacity
At 1M events/day:
- ~11 events/second average
- ~20-50 events/second peak
- Current implementation handles comfortably on single MongoDB instance

### Bottlenecks & Solutions

**1. Single MongoDB Instance**
- Limit: ~100-200 ops/second on commodity hardware
- Solution: Sharding by `sessionId` hash
- Shard key: `{ sessionId: 1 }` (natural partition boundary)

**2. Event Query Performance**
- Current index: `{ sessionId: 1, timestamp: 1 }`
- Problem: Covers most queries; no additional work needed until CPU bound
- Solution: Read replicas for GET requests

**3. Connection Pooling**
- NestJS + Mongoose: Automatic connection pool
- Default: 10 connections
- Adequate for thousands of concurrent users

**4. Pagination**
- Current: Limit/Offset
- Problem: Inefficient for large offsets (e.g., offset=1000000)
- Solution: Cursor-based pagination using `timestamp` + `_id`
  ```
  db.events.find({
    sessionId: "...",
    timestamp: { $gte: lastTimestamp },
    _id: { $gt: lastId }
  }).sort({ timestamp: 1, _id: 1 }).limit(50)
  ```

**5. Data Retention**
- Problem: Old events accumulate indefinitely
- Solution: Archive completed sessions older than X days
- TTL index: `db.sessions.createIndex({ endedAt: 1 }, { expireAfterSeconds: 7776000 })`

### Horizontal Scaling
- **Stateless API**: No shared mutable state; scales horizontally
- **Load Balancer**: Route requests across multiple instances
- **Shared MongoDB**: All instances access same database
- **No Session Affinity**: Requests can hit any instance

## What Was Left Out (Intentionally)

### 1. Authentication & Authorization
- **Not Included**: No user identification, roles, or access control
- **Reasoning**: Out of scope for take-home; reverse proxy can handle at infrastructure level
- **Future**: Add JWT tokens + role-based access control

### 2. Input Validation
- **Not Included**: No class-validator or schema validation
- **Reasoning**: DTOs use TypeScript interfaces; sufficient for correctness
- **Future**: Add `@IsString()`, `@IsNotEmpty()` decorators from class-validator

### 3. Request Logging & Monitoring
- **Not Included**: No structured logging, tracing, or metrics
- **Reasoning**: Infrastructure concern; handled by deployment environment
- **Future**: Add Winston logger, OpenTelemetry tracing

### 4. Tests
- **Not Included**: No unit or integration tests
- **Reasoning**: Time constraint; focus on correctness of implementation
- **Future**: Add Jest tests for repositories, services, critical paths

### 5. Rate Limiting
- **Not Included**: No throttling or quota enforcement
- **Reasoning**: Infrastructure concern; implement at API gateway level
- **Future**: Add RateLimitGuard if needed

### 6. Pagination: Cursor-Based
- **Not Included**: Using limit/offset pagination
- **Reasoning**: Simpler API; sufficient for typical use case (small session event counts)
- **Future**: Switch to cursor-based if session events grow to 100k+

### 7. Event Filtering
- **Not Included**: Cannot filter events by type or payload
- **Reasoning**: Simple API; filtering done client-side if needed
- **Future**: Add query params like `?type=bot_speech`

### 8. Soft Deletes
- **Not Included**: Events cannot be deleted; immutable
- **Reasoning**: Correct for audit logs; can use archival instead
- **Future**: Implement TTL for auto-archival of old sessions

### 9. Event Ordering Guarantees
- **Not Included**: No global clock; timestamp may have microsecond precision loss
- **Reasoning**: Event creation is local to session; ordering within session sufficient
- **Future**: Use distributed tracing IDs if cross-session ordering needed

### 10. Graceful Shutdown
- **Not Included**: No connection draining or cleanup hooks
- **Reasoning**: Stateless API; safe to kill at any time
- **Future**: Add `OnModuleDestroy` lifecycle hook for connection cleanup in production

## Database Schema

### Sessions Collection
```javascript
{
  _id: ObjectId,
  sessionId: String (unique, indexed),
  status: String (enum: initiated, active, completed, failed),
  language: String,
  startedAt: Date (default: now),
  endedAt: Date | null,
  metadata: Object (optional)
}
```

### Events Collection
```javascript
{
  _id: ObjectId,
  sessionId: String (indexed),
  eventId: String,
  type: String (enum: user_speech, bot_speech, system),
  payload: Object,
  timestamp: Date (indexed, default: now)
}
```

**Unique Constraints**:
- Sessions: `{ sessionId: 1 }`
- Events: `{ sessionId: 1, eventId: 1 }`

**Compound Indexes**:
- Events: `{ sessionId: 1, timestamp: 1 }` for fast event retrieval and sorting

## Error Handling

### Network Errors
- MongoDB connection failures: 500 Internal Server Error
- NestJS default error handling applies

### Business Logic Errors
- Session not found: 404 Not Found
- Invalid request body: 400 Bad Request
- Duplicate key on insert (race condition): Retried in application layer

### Duplicate Prevention
Both session creation and event addition handle duplicates gracefully:
- If duplicate detected (during initial check), return existing resource
- If duplicate detected (after insert fails), retry lookup and return resource
- Client receives same response whether request was first or retry

## Concurrency Example

### Scenario: Two concurrent event creations for same session
```
Thread A: POST /sessions/s1/events { eventId: "e1", ... }
Thread B: POST /sessions/s1/events { eventId: "e1", ... }

Thread A: Check if e1 exists → No
Thread B: Check if e1 exists → No
Thread A: Insert e1 → Success
Thread B: Insert e1 → E11000 Error (duplicate key)
Thread B: Retry lookup for e1 → Found
Thread A: Return e1 to client
Thread B: Return e1 to client (same event)
```

Both clients see the same event; no duplicate created. Safe.

## Monitoring & Operations

### Health Check (Future)
```
GET /health
```

### Metrics (Future)
- Sessions created/completed per minute
- Events per session (distribution)
- MongoDB query latency (p50, p99)
- Error rate by endpoint

### Operational Procedures

**Backup Strategy**:
- MongoDB point-in-time recovery (PITR) snapshots
- Daily full backup + incremental transaction logs

**Recovery**:
- Restore from snapshot if data corruption detected
- Replay transaction logs to recover to specific point in time

**Scaling**:
- Monitor CPU, memory, disk on MongoDB
- Add read replicas when read latency exceeds threshold
- Shard by sessionId when single instance approaches write limits
