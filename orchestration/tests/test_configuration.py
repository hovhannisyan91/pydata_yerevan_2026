import pytest
from pydantic import SecretStr

from orchestration.configuration import load_settings


def test_base_and_development_override(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = load_settings("development")
    assert settings.etl.batch_size == 500


def test_alias_and_environment_override(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("POSTGRES_PASSWORD", "super-secret")
    settings = load_settings("dev")
    assert settings.environment == "development"
    assert settings.database.password.get_secret_value() == "super-secret"


def test_secrets_are_redacted(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SLACK_WEBHOOK_URL", "https://example.invalid/secret")
    settings = load_settings("development")
    assert isinstance(settings.slack.webhook_url, SecretStr)
    assert "example.invalid" not in repr(settings)
