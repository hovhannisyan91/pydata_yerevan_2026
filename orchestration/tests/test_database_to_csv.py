from pathlib import Path

import pytest

from orchestration.flows.database_to_csv import resolve_output_path
from orchestration.notifications import format_flow_notification


def test_resolve_output_path_creates_output_directory(tmp_path: Path) -> None:
    output_dir = tmp_path / "output"

    result = resolve_output_path(str(output_dir), "sales_file", "sales.csv")

    assert result == output_dir / "sales.csv"
    assert output_dir.is_dir()


@pytest.mark.parametrize("filename", ["../escape.csv", "nested/file.csv", "sales.txt"])
def test_resolve_output_path_rejects_unsafe_filename(
    tmp_path: Path,
    filename: str,
) -> None:
    with pytest.raises(ValueError):
        resolve_output_path(str(tmp_path), "sales_file", filename)


def test_flow_notification_contains_operational_context() -> None:
    message = format_flow_notification(
        flow_name="database-to-csv",
        environment="development",
        status="FAILED",
        run_id="run-123",
        row_count=7,
        duration_seconds=1.25,
        details={"source": "landing.sales_file", "error": "test failure"},
    )

    assert "❌" in message
    assert "database-to-csv" in message
    assert "FAILED" in message
    assert "run-123" in message
    assert "landing.sales_file" in message
    assert "test failure" in message
