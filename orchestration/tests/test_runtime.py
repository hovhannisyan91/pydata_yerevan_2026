from datetime import date
from pathlib import Path

import pytest

from orchestration.runtime import next_flow_run_name, validate_postgres_identifier


def test_run_names_increment_and_reset_by_date(tmp_path: Path) -> None:
    counter = tmp_path / "counter.sqlite3"

    assert next_flow_run_name(counter_path=counter, run_date=date(2026, 7, 25)) == "20260725-1"
    assert next_flow_run_name(counter_path=counter, run_date=date(2026, 7, 25)) == "20260725-2"
    assert next_flow_run_name(counter_path=counter, run_date=date(2026, 7, 26)) == "20260726-1"


@pytest.mark.parametrize("value", ["Sales", "landing.sales", "sales-file", 'sales"'])
def test_postgres_identifier_rejects_unsafe_values(value: str) -> None:
    with pytest.raises(ValueError, match="Unsafe PostgreSQL identifier"):
        validate_postgres_identifier(value)
