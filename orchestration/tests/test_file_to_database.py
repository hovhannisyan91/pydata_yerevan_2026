from pathlib import Path

import pandas as pd
import pytest

from orchestration.flows.file_to_database import (
    archive_input_file,
    combine_source_frames,
    discover_input_files,
    read_source_file,
)


def test_read_source_csv(tmp_path: Path) -> None:
    source = tmp_path / "source.csv"
    pd.DataFrame({"id": [1, 2], "name": ["one", "two"]}).to_csv(source, index=False)

    result = read_source_file(str(source))

    assert result.to_dict(orient="records") == [
        {"id": 1, "name": "one"},
        {"id": 2, "name": "two"},
    ]


def test_read_source_rejects_unsupported_extension(tmp_path: Path) -> None:
    source = tmp_path / "source.txt"
    source.write_text("id\n1\n", encoding="utf-8")

    with pytest.raises(ValueError, match="Supported source file types"):
        read_source_file(str(source))


def test_read_source_rejects_empty_file(tmp_path: Path) -> None:
    source = tmp_path / "source.csv"
    source.write_text("id,name\n", encoding="utf-8")

    with pytest.raises(ValueError, match="contains no rows"):
        read_source_file(str(source))


def test_discover_input_files_excludes_archive_and_unsupported_files(tmp_path: Path) -> None:
    (tmp_path / "one.csv").write_text("id\n1\n", encoding="utf-8")
    (tmp_path / "two.json").write_text('[{"id": 2}]', encoding="utf-8")
    (tmp_path / "ignore.txt").write_text("id\n3\n", encoding="utf-8")
    archive = tmp_path / "archive"
    archive.mkdir()
    (archive / "old.csv").write_text("id\n0\n", encoding="utf-8")

    discovered = discover_input_files(str(tmp_path))

    assert [path.name for path in discovered] == ["one.csv", "two.json"]


def test_combine_source_frames_rejects_mismatched_columns(tmp_path: Path) -> None:
    sources = [tmp_path / "one.csv", tmp_path / "two.csv"]
    dataframes = [pd.DataFrame({"id": [1]}), pd.DataFrame({"name": ["two"]})]

    with pytest.raises(ValueError, match="do not match"):
        combine_source_frames(sources, dataframes)


def test_archive_input_file_moves_with_collision_safe_name(tmp_path: Path) -> None:
    source = tmp_path / "sales.csv"
    source.write_text("id\n1\n", encoding="utf-8")

    first = Path(archive_input_file.fn(str(source), str(tmp_path)))
    source.write_text("id\n2\n", encoding="utf-8")
    second = Path(archive_input_file.fn(str(source), str(tmp_path)))

    assert first == tmp_path / "archive" / "sales.csv"
    assert first.read_text(encoding="utf-8") == "id\n1\n"
    assert second.parent == tmp_path / "archive"
    assert second.name.startswith("sales_")
    assert second.read_text(encoding="utf-8") == "id\n2\n"
    assert not source.exists()
