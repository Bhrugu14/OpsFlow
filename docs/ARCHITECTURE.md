# Architecture

OpsFlow is organized as a modular Next.js application with server-side APIs, a PostgreSQL data model, Redis-backed infrastructure, background workers, and a separate WebSocket process.

## Multi-Tenancy

Tenant isolation is modeled through `Organization` and `Membership`. Business entities such as customers, teams, projects, tickets, comments, attachments, notifications, and audit logs carry `organizationId`.

The API resolves the current user from a signed token, loads their membership for the target organization, and requires an explicit permission before executing the database query. Queries include `organizationId` even after authorization succeeds to guard against accidental cross-tenant access.

## Authorization

Roles:

- `ADMIN` - workspace settings, membership management, project and ticket administration
- `MANAGER` - customer, project, and ticket operations
- `MEMBER` - assigned work and collaboration

Permissions are represented in code instead of scattered boolean checks. This keeps access decisions reviewable and testable.

## Data Access

PostgreSQL is the source of truth. Prisma models include composite indexes for high-volume access paths, especially ticket lists:

- `organizationId, status, updatedAt`
- `organizationId, projectId, status, position`
- `organizationId, assigneeId, status`

The API uses cursor pagination for ticket and activity feeds so the UI can handle large workspaces without loading entire tables.

## Redis

Redis is used for:

- short-lived cache entries, such as organization metadata
- rate-limit counters
- BullMQ queues
- WebSocket scaling support in future deployments

## Background Jobs

Slow or retryable work, such as notification fan-out and email delivery, is queued through BullMQ. The API records the business mutation, writes an audit log, enqueues follow-up work, and returns without waiting on external systems.

## Observability

Structured logs include request and tenant context where available. Audit logs capture user-visible business events. Health checks verify API availability and can be extended to check PostgreSQL and Redis readiness separately.
