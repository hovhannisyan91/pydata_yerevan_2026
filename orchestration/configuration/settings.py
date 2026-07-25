"""Typed application configuration."""

from pydantic import BaseModel, Field, SecretStr


class DatabaseSettings(BaseModel):
    host: str = "localhost"
    port: int = Field(default=5432, ge=1, le=65535)
    user: str = "pydata"
    password: SecretStr = SecretStr("change_me")
    database: str = "pydata_warehouse"


class LoggingSettings(BaseModel):
    level: str = "DEBUG"
    rotation: str = "10 MB"
    retention: str = "14 days"


class SlackSettings(BaseModel):
    enabled: bool = False
    webhook_url: SecretStr | None = None


class ETLSettings(BaseModel):
    batch_size: int = Field(default=1000, gt=0)


class AppSettings(BaseModel):
    environment: str
    database: DatabaseSettings
    logging: LoggingSettings
    slack: SlackSettings
    etl: ETLSettings
