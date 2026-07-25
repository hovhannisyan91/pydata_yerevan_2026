# Orchestration

The application intentionally contains only:

- `flows/file_to_database.py`: input files → PostgreSQL → archive.
- `flows/database_to_csv.py`: PostgreSQL table → output CSV.
- configuration, database connection, logging, Slack, and runtime helpers.

Tasks live beside their flow because they are not shared. `prefect.yaml` at the
repository root is the single deployment manifest.

The process worker polls the work pool and executes flow runs. It is not the
scheduler, database, or source of deployment definitions; those remain with the
Prefect API and PostgreSQL.
