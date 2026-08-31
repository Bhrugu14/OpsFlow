"""
OpsFlow load test.

Locust spins up many simulated "users". Each one runs on_start() once (here: log
in and remember the workspace), then loops forever picking a @task at random,
weighted by the number in @task(n), pausing wait_time between calls. Locust
records latency + failures per request name and shows RPS, p50/p95, and error
rate live.

Run with a web UI:

    loadtest/.venv/bin/locust -f loadtest/locustfile.py --host http://localhost:3100
    # then open http://localhost:8089

Run headless (for a scripted POC):

    loadtest/.venv/bin/locust -f loadtest/locustfile.py --host http://localhost:3100 \
        --headless --users 50 --spawn-rate 5 --run-time 2m

Notes:
- The API rate-limits /api/auth/login (default 20/min per IP). All load traffic
  comes from one IP, so raise it for the test: RATE_LIMIT_LOGIN=100000 in .env
  before starting the app.
- Writes (POST /api/tickets) are enabled by default at a low weight. Set
  OPSFLOW_LOAD_WRITES=0 to make the run purely read-only, or re-run `pnpm db:seed`
  afterwards to reset data.
"""

import os
import random

from locust import HttpUser, between, task

PASSWORD = os.getenv("OPSFLOW_LOAD_PASSWORD", "password123!")
DO_WRITES = os.getenv("OPSFLOW_LOAD_WRITES", "1") != "0"

# Seeded accounts, see prisma/seed.ts. "writes" mirrors RBAC: ADMIN/MANAGER can
# create tickets, MEMBER cannot (the API would return 403).
ACCOUNTS = [
    {"slug": "acme-inc", "email": "priya@acme.test", "writes": True},
    {"slug": "acme-inc", "email": "mateo@acme.test", "writes": True},
    {"slug": "acme-inc", "email": "ava@acme.test", "writes": False},
    {"slug": "globex", "email": "dana@globex.test", "writes": True},
    {"slug": "globex", "email": "sam@globex.test", "writes": False},
]

SEARCH_TERMS = ["cursor", "audit", "redis", "SLA", "health", "onboarding", "queue", "tenant"]
STATUSES = ["BACKLOG", "TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]


class WorkspaceUser(HttpUser):
    """One person working in a workspace: mostly reading ticket lists and
    searching, occasionally creating or moving a ticket."""

    wait_time = between(1, 4)

    def on_start(self):
        self.account = random.choice(ACCOUNTS)
        self.next_cursor = None
        self.project_ids = []

        with self.client.post(
            "/api/auth/login",
            json={
                "organizationSlug": self.account["slug"],
                "email": self.account["email"],
                "password": PASSWORD,
            },
            name="POST /api/auth/login",
            catch_response=True,
        ) as resp:
            if resp.status_code != 200:
                resp.failure(f"login {resp.status_code}: {resp.text[:120]}")
                self.stop()
                return
            body = resp.json()
            self.org_id = body["organization"]["id"]
            self.role = body["role"]

    @task(12)
    def list_tickets(self):
        with self.client.get(
            "/api/tickets",
            params={"organizationId": self.org_id, "take": 20},
            name="GET /api/tickets",
            catch_response=True,
        ) as resp:
            if resp.ok:
                self.next_cursor = resp.json().get("nextCursor")

    @task(5)
    def next_page(self):
        if not self.next_cursor:
            return
        self.client.get(
            "/api/tickets",
            params={"organizationId": self.org_id, "take": 20, "cursor": self.next_cursor},
            name="GET /api/tickets [page 2+]",
        )

    @task(4)
    def filtered_tickets(self):
        self.client.get(
            "/api/tickets",
            params={"organizationId": self.org_id, "status": random.choice(STATUSES), "take": 20},
            name="GET /api/tickets [filtered]",
        )

    @task(6)
    def search(self):
        self.client.get(
            "/api/search",
            params={"organizationId": self.org_id, "q": random.choice(SEARCH_TERMS)},
            name="GET /api/search",
        )

    @task(3)
    def notifications(self):
        self.client.get(
            "/api/notifications",
            params={"organizationId": self.org_id},
            name="GET /api/notifications",
        )

    @task(2)
    def open_board(self):
        self.client.get("/dashboard", name="GET /dashboard")

    @task(1)
    def create_ticket(self):
        if not (DO_WRITES and self.account["writes"]):
            return
        if not self.project_ids:
            resp = self.client.get(
                "/api/projects",
                params={"organizationId": self.org_id},
                name="GET /api/projects",
            )
            if not resp.ok:
                return
            self.project_ids = [p["id"] for p in resp.json().get("projects", [])]
        if not self.project_ids:
            return
        self.client.post(
            "/api/tickets",
            json={
                "organizationId": self.org_id,
                "projectId": random.choice(self.project_ids),
                "title": f"Load test ticket {random.randint(1000, 999999)}",
                "priority": random.choice(["LOW", "MEDIUM", "HIGH", "URGENT"]),
            },
            name="POST /api/tickets",
        )
