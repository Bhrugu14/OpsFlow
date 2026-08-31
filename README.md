# OpsFlow

OpsFlow is a multi-tenant operations SaaS for companies managing users, teams, customers, projects, tickets, activity, notifications, reports, and settings.

The system is intentionally designed around senior engineering topics: tenant isolation, API-layer authorization, indexed server-side queries, cursor pagination, background work, real-time collaboration, auditability, and operational readiness.

## Architecture

```text
Company A --\
Company B ---- SaaS API -- PostgreSQL
Company C --/              |
                           +-- Redis cache
                           +-- BullMQ workers
                           +-- WebSocket server
```

Every persistent resource has an `organizationId`. API handlers resolve the current membership from the request token and apply role and permission checks before reading or mutating data.

## Stack

- Next.js and TypeScript for the web app and API handlers
- PostgreSQL with Prisma for relational data and migrations
- Redis for cache, rate limiting, queues, and real-time fan-out support
- BullMQ for background jobs
- Socket.IO for workspace-scoped real-time events
- Vitest and Playwright for unit, integration, and E2E tests
- Docker Compose for local infrastructure

## Local Development

```bash
cp .env.example .env
docker compose up -d postgres redis
pnpm install
pnpm db:migrate   # applies prisma/migrations
pnpm db:seed      # loads two demo workspaces
pnpm dev
```

Seeded logins (password `password123!`):

| Workspace slug | Email | Role |
| --- | --- | --- |
| `acme-inc` | `priya@acme.test` | ADMIN |
| `acme-inc` | `mateo@acme.test` | MANAGER |
| `acme-inc` | `ava@acme.test` | MEMBER |
| `globex` | `dana@globex.test` | ADMIN |

Optional worker processes:

```bash
pnpm worker
pnpm realtime
```

## Running with Docker

```bash
docker compose up -d postgres redis
docker build -t opsflow .
docker run --rm -p 3000:3000 --env-file .env opsflow   # runs migrate deploy, then next start
```

## Load testing

A Locust load test lives in [`loadtest/`](loadtest/README.md). It logs in as the
seeded accounts and drives the ticket, search, and board endpoints under
concurrency to show that indexed queries + cursor pagination hold up.

```bash
python3 -m venv loadtest/.venv
loadtest/.venv/bin/pip install -r loadtest/requirements.txt
loadtest/.venv/bin/locust -f loadtest/locustfile.py --host http://localhost:3000
```

## Key Design Choices

- Tenant isolation is enforced in database queries and authorization helpers, not only in UI state.
- RBAC uses organization memberships with `ADMIN`, `MANAGER`, and `MEMBER` roles.
- Ticket lists use indexed filtering and cursor pagination.
- Comments, notification delivery, and audit events are separated from the user-facing request path where practical.
- Redis stores short-lived organization metadata and rate-limit counters.

## Repository Map

- `src/app` - Next.js routes, pages, and API handlers
- `src/components` - Product UI components
- `src/lib` - auth, permissions, database, Redis, logging, pagination, validation
- `src/server/jobs` - BullMQ queue and worker setup
- `src/server/realtime` - Socket.IO server
- `loadtest/` - Locust load test
- `prisma/schema.prisma` - database model and indexes
- `docs/ARCHITECTURE.md` - deeper system notes
