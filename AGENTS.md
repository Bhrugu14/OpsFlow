# OpsFlow Engineering Context

OpsFlow is a portfolio-grade multi-tenant SaaS operations platform. Treat it as a real product codebase, not a demo scaffold.

## Product Shape

Companies create isolated workspaces containing users, teams, customers, projects, tickets, comments, attachments, notifications, reports, audit logs, and settings.

## Engineering Rules

- Scope every organization-owned database query by `organizationId`.
- Resolve authorization in API/server code before data access.
- Keep RBAC explicit: `ADMIN`, `MANAGER`, `MEMBER`.
- Prefer small server utilities in `src/lib` over repeating auth, pagination, cache, and response logic.
- Avoid cosmetic churn unless the change directly improves usability.
- Add or update tests when changing permissions, query behavior, or API contracts.

## Quality Bar

- Mutations should create audit records for meaningful business events.
- Large collections should use server-side filtering and cursor pagination.
- Background work belongs in BullMQ queues, not inside slow request handlers.
- Real-time events should be organization-scoped.
- Documentation should describe production tradeoffs without sounding like a tutorial.
