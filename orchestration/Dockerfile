FROM prefecthq/prefect:3-python3.12

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY pyproject.toml README.md ./
COPY config ./config
COPY orchestration ./orchestration
COPY prefect.yaml ./prefect.yaml

RUN pip install .

EXPOSE 4200

CMD ["prefect", "server", "start", "--host", "0.0.0.0"]
