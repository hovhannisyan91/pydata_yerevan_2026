# Infrastructure

Docker Compose starts:

- `postgres`: `pydata_warehouse` plus the Prefect metadata database.
- `prefect`: API/UI, deployment registration, and process worker.

The worker continuously polls `pydata-process-pool`. When the Prefect API offers
a run, the worker creates its subprocess, monitors it, and reports logs and the
final state. Scheduling and metadata remain in the API; pipeline data remains
in PostgreSQL and the mounted `input/` and `output/` directories.

```bash
docker compose --env-file .env -f infrastructure/compose.yaml up --build -d
docker compose --env-file .env -f infrastructure/compose.yaml ps
docker compose --env-file .env -f infrastructure/compose.yaml logs -f prefect
docker compose --env-file .env -f infrastructure/compose.yaml down
```

All credentials come from the repository-root `.env`.
