# Load testing OpsFlow with Locust

[Locust](https://locust.io/) is a load-testing tool. You write normal Python
describing what one user does; Locust runs thousands of copies of that user
against your app and reports throughput and latency.

## How it works

- **`HttpUser`** — one simulated user. `self.client` is an HTTP session
  (cookies persist, so logging in once keeps the user authenticated).
- **`on_start`** — runs once per user. Ours logs in as a seeded account and
  stores the `organizationId`.
- **`@task(n)`** — an action the user can take. `n` is its relative weight;
  Locust picks one at random each loop. Ours is read-heavy (list tickets,
  paginate, filter, search) with a small slice of writes, which is the realistic
  shape of traffic for this kind of app.
- **`wait_time`** — the pause between actions, so each user looks human.
- Locust aggregates every request by its `name=` and reports requests/sec,
  median / 95th-percentile latency, and failure rate — live in the web UI and as
  a summary table at the end of a headless run.

`--users` is the peak number of concurrent users; `--spawn-rate` is how many are
added per second until the peak is reached.

## Setup

```bash
python3 -m venv loadtest/.venv
loadtest/.venv/bin/pip install -r loadtest/requirements.txt
```

## Before you run

1. The app, worker, Postgres and Redis must be up (see the root README).
2. `/api/auth/login` is rate-limited (default 20/min per IP). All load traffic
   comes from one IP, so raise it just for the test — add to `.env` and restart
   the app:

   ```
   RATE_LIMIT_LOGIN=100000
   ```

3. Make sure the database is seeded (`pnpm db:seed`) — the test logs in as the
   seeded accounts.

## Run it

Web UI (recommended for a demo — you can watch the graphs):

```bash
loadtest/.venv/bin/locust -f loadtest/locustfile.py --host http://localhost:3100
# open http://localhost:8089, enter users + spawn rate, Start
```

Headless (scripted, prints a summary table):

```bash
loadtest/.venv/bin/locust -f loadtest/locustfile.py --host http://localhost:3100 \
  --headless --users 50 --spawn-rate 5 --run-time 2m
```

Read-only run (no ticket creation):

```bash
OPSFLOW_LOAD_WRITES=0 loadtest/.venv/bin/locust -f loadtest/locustfile.py \
  --host http://localhost:3100 --headless -u 50 -r 5 -t 1m
```

## What the POC demonstrates

- Ticket list endpoints stay fast under concurrency because the queries are
  indexed and use cursor pagination instead of loading whole tables.
- Every request is authorized and tenant-scoped on the server, and that check
  holds up under load.
- Writes still return quickly because notification fan-out is handed to the
  BullMQ worker rather than done in the request.

The write task inserts real rows. Re-run `pnpm db:seed` (or
`pnpm prisma migrate reset`) to reset afterwards.
