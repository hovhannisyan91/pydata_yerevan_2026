"""A deliberately small, failure-tolerant Slack webhook integration."""

from collections.abc import Mapping

import httpx

from orchestration.logger import logger


def format_flow_notification(
    *,
    flow_name: str,
    environment: str,
    status: str,
    run_id: str,
    row_count: int,
    duration_seconds: float,
    details: Mapping[str, object] | None = None,
) -> str:
    """Build a readable lifecycle notification without including secret values."""
    normalized_status = status.upper()
    icon = "✅" if normalized_status == "COMPLETED" else "❌"
    lines = [
        f"{icon} *Prefect flow {normalized_status.lower()}*",
        f"• Flow: `{flow_name}`",
        f"• Environment: `{environment}`",
        f"• Status: *{normalized_status}*",
        f"• Run ID: `{run_id}`",
        f"• Rows: `{row_count:,}`",
        f"• Duration: `{duration_seconds:.2f}s`",
    ]
    for key, value in (details or {}).items():
        label = key.replace("_", " ").title()
        lines.append(f"• {label}: `{value}`")
    return "\n".join(lines)


def send_slack_notification(
    message: str,
    enabled: bool,
    webhook_url: str | None,
) -> bool:
    if not enabled:
        logger.info("Slack notification is disabled")
        return False
    if not webhook_url:
        logger.warning("Slack notification enabled, but no webhook is configured")
        return False
    try:
        response = httpx.post(webhook_url, json={"text": message}, timeout=5.0)
        response.raise_for_status()
    except httpx.HTTPError as error:
        logger.error("Slack notification failed: {}", type(error).__name__)
        return False
    logger.info("Slack notification sent")
    return True
