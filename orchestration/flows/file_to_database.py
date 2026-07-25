"""Load files from an input directory into PostgreSQL, then archive them."""

import shutil
from datetime import UTC, datetime
from pathlib import Path
from time import perf_counter
from typing import Literal

import pandas as pd
from prefect import flow, task
from prefect.runtime import flow_run
from sqlalchemy import Engine, text

from orchestration.configuration import load_settings
from orchestration.database import create_database_engine
from orchestration.logger import configure_logger, log_error, log_info
from orchestration.notifications import format_flow_notification, send_slack_notification
from orchestration.runtime import next_flow_run_name, validate_postgres_identifier

WriteMode = Literal["append", "replace", "fail"]
SUPPORTED_SUFFIXES = {".csv", ".json"}
FLOW_NAME = "input-file-etl"


def discover_input_files(input_dir: str) -> list[Path]:
    """Return supported files directly inside the input directory."""
    root = Path(input_dir).expanduser().resolve()
    root.mkdir(parents=True, exist_ok=True)
    (root / "archive").mkdir(parents=True, exist_ok=True)
    return sorted(
        path
        for path in root.iterdir()
        if path.is_file() and path.suffix.lower() in SUPPORTED_SUFFIXES
    )


def read_source_file(file_path: str) -> pd.DataFrame:
    """Read a supported source file and reject empty inputs."""
    path = Path(file_path).expanduser().resolve()
    if not path.is_file():
        raise FileNotFoundError(f"Source file does not exist: {path}")

    match path.suffix.lower():
        case ".csv":
            dataframe = pd.read_csv(path)
        case ".json":
            dataframe = pd.read_json(path)
        case _:
            raise ValueError("Supported source file types are .csv and .json")

    if dataframe.empty:
        raise ValueError(f"Source file contains no rows: {path}")
    if dataframe.columns.empty:
        raise ValueError(f"Source file contains no columns: {path}")
    return dataframe


def combine_source_frames(
    source_files: list[Path],
    dataframes: list[pd.DataFrame],
) -> pd.DataFrame:
    """Combine files only when their ordered column sets match."""
    if not source_files or not dataframes:
        raise ValueError("No source dataframes were provided")
    expected_columns = list(dataframes[0].columns)
    for source, dataframe in zip(source_files[1:], dataframes[1:], strict=True):
        if list(dataframe.columns) != expected_columns:
            raise ValueError(f"Columns in {source.name} do not match {source_files[0].name}")
    return pd.concat(dataframes, ignore_index=True)


@task(
    name="extract-file",
    task_run_name="extract-source-file",
    retries=2,
    retry_delay_seconds=2,
    persist_result=False,
)
def extract_file(file_path: str) -> pd.DataFrame:
    dataframe = read_source_file(file_path)
    print(f"Extracted {len(dataframe):,} rows from {file_path}")
    return dataframe


@task(
    name="load-file-to-postgresql",
    task_run_name="load-file-to-postgresql",
    persist_result=False,
)
def load_file(
    engine: Engine,
    dataframe: pd.DataFrame,
    schema_name: str,
    table_name: str,
    write_mode: WriteMode,
    batch_size: int,
) -> int:
    schema = validate_postgres_identifier(schema_name)
    table = validate_postgres_identifier(table_name)

    with engine.begin() as connection:
        connection.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{schema}"'))
        dataframe.to_sql(
            table,
            connection,
            schema=schema,
            if_exists=write_mode,
            index=False,
            chunksize=batch_size,
            method="multi",
        )
    print(f"Loaded {len(dataframe):,} rows into {schema}.{table}")
    return len(dataframe)


@task(
    name="archive-input-file",
    task_run_name="archive-input-file",
    persist_result=False,
)
def archive_input_file(file_path: str, input_dir: str) -> str:
    """Move a successfully processed file into input/archive using shutil."""
    root = Path(input_dir).expanduser().resolve()
    source = Path(file_path).expanduser().resolve()
    if source.parent != root:
        raise ValueError(f"Refusing to archive a file outside the input directory: {source}")
    if not source.is_file():
        raise FileNotFoundError(f"Cannot archive missing source file: {source}")

    archive_dir = root / "archive"
    archive_dir.mkdir(parents=True, exist_ok=True)
    destination = archive_dir / source.name
    if destination.exists():
        timestamp = datetime.now(UTC).strftime("%Y%m%d_%H%M%S_%f")
        destination = archive_dir / f"{source.stem}_{timestamp}{source.suffix}"
    moved_path = Path(shutil.move(str(source), str(destination)))
    log_info(f"Archived {source.name} to {moved_path}")
    return str(moved_path)


@flow(
    name=FLOW_NAME,
    flow_run_name=next_flow_run_name,
    log_prints=True,
    persist_result=False,
)
def file_to_database_flow(
    input_dir: str = "input",
    table_name: str = "sales_file",
    schema_name: str = "landing",
    environment: str = "development",
    write_mode: WriteMode = "replace",
    send_notification: bool | None = None,
) -> dict[str, object]:
    """Load all supported input files and archive them only after a successful load."""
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
    source_files: list[Path] = []
    loaded_rows = 0
    try:
        source_files = discover_input_files(input_dir)
        if not source_files:
            raise FileNotFoundError(f"No CSV or JSON files found in {Path(input_dir).resolve()}")

        log_info(f"Discovered {len(source_files)} input file(s)")
        dataframes = [extract_file(str(path)) for path in source_files]
        dataframe = combine_source_frames(source_files, dataframes)
        engine = create_database_engine(settings.database)
        loaded_rows = load_file(
            engine,
            dataframe,
            schema_name,
            table_name,
            write_mode,
            settings.etl.batch_size,
        )
        archived_files = [archive_input_file(str(path), input_dir) for path in source_files]
        duration = perf_counter() - started
        target = f"{schema_name}.{table_name}"
        log_info(
            f"Completed {FLOW_NAME}: loaded {loaded_rows:,} rows into {target} "
            f"and archived {len(archived_files)} file(s)"
        )
        send_slack_notification(
            format_flow_notification(
                flow_name=FLOW_NAME,
                environment=settings.environment,
                status="COMPLETED",
                run_id=run_id,
                row_count=loaded_rows,
                duration_seconds=duration,
                details={
                    "target": target,
                    "files": len(archived_files),
                    "archive": str(Path(input_dir).resolve() / "archive"),
                },
            ),
            notify,
            webhook,
        )
        return {
            "status": "COMPLETED",
            "target": target,
            "loaded_rows": loaded_rows,
            "archived_files": archived_files,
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
                row_count=loaded_rows,
                duration_seconds=duration,
                details={
                    "input": str(Path(input_dir).resolve()),
                    "error": safe_error[:300],
                },
            ),
            notify,
            webhook,
        )
        raise
    finally:
        if engine is not None:
            engine.dispose()


if __name__ == "__main__":
    file_to_database_flow(
        input_dir="input",
        table_name="sales_file",
        write_mode="replace",
        send_notification=True,
    )
