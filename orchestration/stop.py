"""Stop the two-service Prefect and PostgreSQL demo."""

import subprocess
from pathlib import Path

COMPOSE_FILE = Path(__file__).resolve().parents[1] / "infrastructure" / "compose.yaml"
ENV_FILE = Path(__file__).resolve().parents[1] / ".env"


def main() -> None:
    if not ENV_FILE.is_file():
        raise SystemExit("Missing .env; Docker Compose requires the database credentials")
    subprocess.run(
        [
            "docker",
            "compose",
            "--env-file",
            str(ENV_FILE),
            "-f",
            str(COMPOSE_FILE),
            "down",
        ],
        check=True,
    )


if __name__ == "__main__":
    main()
