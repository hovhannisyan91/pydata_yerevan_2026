"""Load layered YAML and environment configuration."""

import os
from collections.abc import Mapping
from pathlib import Path
from typing import Any

import yaml
from dotenv import load_dotenv

from orchestration.configuration.settings import AppSettings

PROJECT_ROOT = Path(__file__).resolve().parents[2]
CONFIG_DIR = PROJECT_ROOT / "config"
ALIASES = {"dev": "development"}


def _deep_merge(base: dict[str, Any], override: Mapping[str, Any]) -> dict[str, Any]:
    result = base.copy()
    for key, value in override.items():
        if isinstance(value, Mapping) and isinstance(result.get(key), dict):
            result[key] = _deep_merge(result[key], value)
        else:
            result[key] = value
    return result


def _read_yaml(path: Path) -> dict[str, Any]:
    if not path.is_file():
        raise ValueError(f"Unknown environment configuration: {path.stem}")
    with path.open(encoding="utf-8") as stream:
        return yaml.safe_load(stream) or {}


def _optional_bool(value: str | None, default: bool) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def load_settings(environment: str = "development") -> AppSettings:
    """Load base YAML, environment YAML, then environment-variable overrides."""
    load_dotenv(PROJECT_ROOT / ".env", override=False)
    selected = ALIASES.get(environment.lower(), environment.lower())
    data = _deep_merge(
        _read_yaml(CONFIG_DIR / "base.yaml"),
        _read_yaml(CONFIG_DIR / f"{selected}.yaml"),
    )

    database = {
        "host": os.getenv("POSTGRES_HOST", "localhost"),
        "port": os.getenv("POSTGRES_PORT", "5432"),
        "user": os.getenv("POSTGRES_USER", "pydata"),
        "password": os.getenv("POSTGRES_PASSWORD", "change_me"),
        "database": os.getenv("POSTGRES_DB", "pydata_warehouse"),
    }
    logging_data = data.get("logging", {})
    logging_data.update(
        {
            key: value
            for key, value in {
                "level": os.getenv("LOG_LEVEL"),
                "rotation": os.getenv("LOG_ROTATION"),
                "retention": os.getenv("LOG_RETENTION"),
            }.items()
            if value is not None
        }
    )
    notifications = data.get("notifications", {})
    slack = {
        "enabled": _optional_bool(os.getenv("ENABLE_SLACK"), notifications.get("enabled", False)),
        "webhook_url": os.getenv("SLACK_WEBHOOK_URL") or None,
    }
    return AppSettings.model_validate(
        {
            "environment": selected,
            "database": database,
            "logging": logging_data,
            "slack": slack,
            "etl": data["etl"],
        }
    )
