"""Simple Loguru setup for console, files, and Prefect UI messages."""

import os
import sys
from contextlib import suppress
from pathlib import Path

from loguru import logger
from prefect import get_run_logger

LOG_DIR = Path(__file__).resolve().parents[1] / "logs"
FORMAT = (
    "<green>{time:YYYY-MM-DD HH:mm:ss.SSS}</green> | <level>{level: <8}</level> | "
    "<cyan>{module}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - "
    "<level>{message}</level>"
)
_configured_signature: tuple[str, str, str] | None = None


def configure_logger(
    level: str | None = None,
    rotation: str | None = None,
    retention: str | None = None,
) -> None:
    """Configure exactly three Loguru handlers, safely across repeated calls."""
    global _configured_signature
    resolved_level: str = level if level is not None else os.environ.get("LOG_LEVEL", "DEBUG")
    resolved_rotation: str = (
        rotation if rotation is not None else os.environ.get("LOG_ROTATION", "10 MB")
    )
    resolved_retention: str = (
        retention if retention is not None else os.environ.get("LOG_RETENTION", "14 days")
    )
    signature = (resolved_level, resolved_rotation, resolved_retention)
    if signature == _configured_signature:
        return
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    logger.remove()
    logger.add(sys.stderr, level=signature[0], format=FORMAT, colorize=True)
    logger.add(
        LOG_DIR / "application.log",
        level=signature[0],
        format=FORMAT,
        rotation=signature[1],
        retention=signature[2],
        colorize=False,
    )
    logger.add(
        LOG_DIR / "errors.log",
        level="ERROR",
        format=FORMAT,
        rotation=signature[1],
        retention=signature[2],
        colorize=False,
    )
    _configured_signature = signature


def log_info(message: str) -> None:
    logger.info(message)
    with suppress(RuntimeError):
        get_run_logger().info(message)


def log_error(message: str) -> None:
    logger.error(message)
    with suppress(RuntimeError):
        get_run_logger().error(message)


configure_logger()
