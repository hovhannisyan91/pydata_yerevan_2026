# Prefect file pipelines

This repository contains two compact Prefect flows:

```text
input/*.csv or *.json → PostgreSQL → input/archive/
PostgreSQL             → output/*.csv
```

1. `file-to-database` loads compatible CSV or JSON files into PostgreSQL and
   archives each successfully processed file with `shutil.move`.
2. `database-to-csv` fetches a PostgreSQL table and saves it as a CSV in
   `output/`.

Both flows send detailed success or failure notifications when Slack is
enabled.

## Start the stack

Requirements: Python 3.12 and Docker Compose.

```bash
cp .env.example .env
# Add the real database credentials and, optionally, Slack settings to .env.
python orchestration/run.py
```

Runtime credentials are always read from the root `.env`; `.env.example` is
only a template.

Open the Prefect UI at <http://localhost:4200>.

The stack has only two services:

- `postgres` stores the warehouse and Prefect metadata databases.
- `prefect` runs the API/UI, registers the two deployments, and starts a
  process worker.

```text
Prefect API → deployment → pydata-process-pool → worker → flow process
                                                       ├─ PostgreSQL
                                                       ├─ input/archive
                                                       ├─ output
                                                       └─ Slack webhook
```

The worker's goal is execution: it polls `pydata-process-pool`, starts a
subprocess for each scheduled or manually triggered run, and sends states and
logs back to Prefect. A deployment describes work; the worker performs it.

## Deploy and run flows

`python orchestration/run.py` starts the stack and automatically registers every
deployment from `prefect.yaml`. To register them again manually:

```bash
prefect config set PREFECT_API_URL=http://localhost:4200/api

# Register all deployment definitions.
prefect deploy --all --no-prompt
```

To register only one deployment definition:

```bash
prefect deploy --name file-to-database --no-prompt
# or:
prefect deploy --name database-to-csv --no-prompt
```

Registering a deployment does not execute it. Put CSV or JSON files directly in
`input/`, then trigger the specific deployed flow you need:

```bash
prefect deployment run input-file-etl/file-to-database
prefect deployment run database-to-csv/database-to-csv
```

Add `--watch` to either command to wait for its terminal state in the CLI. The
worker must be online to execute the scheduled run.

Flow run names are a shared daily sequence: `20260725-1`, `20260725-2`, and so
on. The counter is persisted in the Prefect state volume and resets to `1` on
the next date.

## Configuration

Important `.env` settings:

```dotenv
POSTGRES_USER=...
POSTGRES_PASSWORD=...
POSTGRES_DB=pydata_warehouse
POSTGRES_PORT_FORWARD=5432
ENABLE_SLACK=true
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
```

For DataGrip, connect to `localhost` using `POSTGRES_PORT_FORWARD`, database
`pydata_warehouse`, schema `landing`, and the user/password from the real
`.env`. If Slack is disabled or the webhook is empty, notifications are skipped
without stopping the flows.

## Main directories

```text
config/          Shared settings
infrastructure/  Docker Compose and database initialization
input/           Incoming and archived files
orchestration/   Flows, tasks, deployments, and startup helpers
output/          Generated CSV exports
```

Stop the stack with:

```bash
python orchestration/stop.py
```
