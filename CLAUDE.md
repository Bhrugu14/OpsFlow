# OpsFlow Context

Use this as the project brief when working in this repository.

OpsFlow is a multi-tenant SaaS operations platform inspired by Jira, ServiceNow, and Linear. The main engineering story is production readiness: organization isolation, API-layer authorization, RBAC, indexed filtering, cursor pagination, background jobs, Redis caching, audit logs, notifications, and real-time collaboration.

Important conventions:

- Every tenant-owned model includes `organizationId`.
- Never trust frontend permissions alone.
- Use `src/lib/auth.ts` to resolve the authenticated membership.
- Use `src/lib/permissions.ts` for role checks.
- Use `src/lib/pagination.ts` for cursor pagination.
- Use `src/lib/audit.ts` for business audit events.
- Use `src/server/jobs/queues.ts` for async work.

When extending the app, preserve the product identity: OpsFlow is a serious operations tool, not a generic task app.
