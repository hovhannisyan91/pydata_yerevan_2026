"""Export a PostgreSQL table to a CSV file in the output directory."""

from pathlib import Path
from time import perf_counter

import pandas as pd
from prefect import flow, task
from prefect.runtime import flow_run
from sqlalchemy import Engine, text

from orchestration.configuration import load_settings
from orchestration.database import create_database_engine
from orchestration.logger import configure_logger, log_error, log_info
from orchestration.notifications import format_flow_notification, send_slack_notification
from orchestration.runtime import next_flow_run_name, validate_postgres_identifier

FLOW_NAME = "database-to-csv"


def resolve_output_path(
    output_dir: str,
    table_name: str,
    output_filename: str | None = None,
) -> Path:
    """Create a safe CSV path directly inside the requested output directory."""
    root = Path(output_dir).expanduser().resolve()
    root.mkdir(parents=True, exist_ok=True)
    filename = output_filename or f"{validate_postgres_identifier(table_name)}_export.csv"
    candidate = Path(filename)
    if candidate.name != filename:
        raise ValueError("output_filename must be a file name, not a path")
    if candidate.suffix.lower() != ".csv":
        raise ValueError("output_filename must use the .csv extension")
    return root / candidate.name


@task(
    name="fetch-database-table",
    task_run_name="fetch-database-table",
    retries=2,
    retry_delay_seconds=2,
    persist_result=False,
)
def fetch_database_table(
    engine: Engine,
    schema_name: str,
    table_name: str,
) -> pd.DataFrame:
    """Fetch a validated PostgreSQL table into a dataframe."""
    schema = validate_postgres_identifier(schema_name)
    table = validate_postgres_identifier(table_name)
    query = text(f'SELECT * FROM "{schema}"."{table}"')
    with engine.connect() as connection:
        dataframe = pd.read_sql(query, connection)
    log_info(f"Fetched {len(dataframe):,} rows from {schema}.{table}")
    return dataframe


@task(
    name="write-output-csv",
    task_run_name="write-output-csv",
    persist_result=False,
)
def write_output_csv(dataframe: pd.DataFrame, output_path: str) -> str:
    """Write the fetched data to CSV."""
    target = Path(output_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    dataframe.to_csv(target, index=False)
    log_info(f"Saved {len(dataframe):,} rows to {target}")
    return str(target)


@flow(
    name=FLOW_NAME,
    flow_run_name=next_flow_run_name,
    log_prints=True,
    persist_result=False,
)
def database_to_csv_flow(
    schema_name: str = "landing",
    table_name: str = "sales_file",
    output_dir: str = "output",
    output_filename: str | None = "sales_file_export.csv",
    environment: str = "development",
    send_notification: bool | None = None,
) -> dict[str, object]:
    """Fetch one database table and save it as CSV with lifecycle notifications."""
    started = perf_counter()
    settings = load_settings(environment)
    configure_logger(
        settings.logging.level,
        settings.logging.rotation,
        settings.logging.retention,
    )
    notify = settings.slack.enabled if send_notification is None else send_notification
    webhook = settings.slack.webhook_url.get_secret_value() if settings.slack.webhook_url else None
    run_id = str(flow_run.id)
    engine: Engine | None = None
    row_count = 0
    source = f"{schema_name}.{table_name}"
    try:
        output_path = resolve_output_path(output_dir, table_name, output_filename)
        engine = create_database_engine(settings.database)
        dataframe = fetch_database_table(engine, schema_name, table_name)
        row_count = len(dataframe)
        saved_path = write_output_csv(dataframe, str(output_path))
        duration = perf_counter() - started
        log_info(f"Completed {FLOW_NAME}: exported {row_count:,} rows from {source}")
        send_slack_notification(
            format_flow_notification(
                flow_name=FLOW_NAME,
                environment=settings.environment,
                status="COMPLETED",
                run_id=run_id,
                row_count=row_count,
                duration_seconds=duration,
                details={"source": source, "output": saved_path},
            ),
            notify,
            webhook,
        )
        return {
            "status": "COMPLETED",
            "source": source,
            "row_count": row_count,
            "output_path": saved_path,
            "duration_seconds": round(duration, 3),
        }
    except Exception as error:
        duration = perf_counter() - started
        safe_error = f"{type(error).__name__}: {error}"
        log_error(f"{FLOW_NAME} failed: {safe_error}")
        send_slack_notification(
            format_flow_notification(
                flow_name=FLOW_NAME,
                environment=settings.environment,
                status="FAILED",
                run_id=run_id,
                row_count=row_count,
                duration_seconds=duration,
                details={"source": source, "error": safe_error[:300]},
            ),
            notify,
            webhook,
        )
        raise
    finally:
        if engine is not None:
            engine.dispose()


if __name__ == "__main__":
    database_to_csv_flow(send_notification=True)
