"""Small runtime helpers shared by the two flows."""

import os
import re
import sqlite3
from datetime import date
from pathlib import Path

DEFAULT_COUNTER_PATH = Path(__file__).resolve().parent / "prefect_db" / "run_names.sqlite3"
POSTGRES_IDENTIFIER = re.compile(r"^[a-z_][a-z0-9_]{0,62}$")


def validate_postgres_identifier(value: str) -> str:
    """Reject identifiers that cannot be safely interpolated into SQL."""
    if not POSTGRES_IDENTIFIER.fullmatch(value):
        raise ValueError(f"Unsafe PostgreSQL identifier: {value!r}")
    return value


def next_flow_run_name(
    *,
    counter_path: Path | None = None,
    run_date: date | None = None,
) -> str:
    """Return the next persistent daily name, for example ``20260725-3``."""
    selected_date = (run_date or date.today()).strftime("%Y%m%d")
    path = counter_path or Path(os.getenv("RUN_NAME_DB", DEFAULT_COUNTER_PATH))
    path.parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(path, timeout=30) as connection:
        connection.execute("BEGIN IMMEDIATE")
        connection.execute(
            "CREATE TABLE IF NOT EXISTS run_counters "
            "(run_date TEXT PRIMARY KEY, sequence INTEGER NOT NULL)"
        )
        row = connection.execute(
            """
            INSERT INTO run_counters (run_date, sequence)
            VALUES (?, 1)
            ON CONFLICT (run_date)
            DO UPDATE SET sequence = sequence + 1
            RETURNING sequence
            """,
            (selected_date,),
        ).fetchone()

    if row is None:
        raise RuntimeError("Could not allocate a flow run name")
    return f"{selected_date}-{row[0]}"
