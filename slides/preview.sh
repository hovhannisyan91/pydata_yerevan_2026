#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repository_dir="$(cd "${script_dir}/.." && pwd)"
quarto_cli="${QUARTO_BIN:-${repository_dir}/.tools/quarto/bin/quarto}"

if [[ ! -x "${quarto_cli}" ]] && command -v quarto >/dev/null 2>&1; then
  quarto_cli="$(command -v quarto)"
fi

if [[ ! -x "${quarto_cli}" ]]; then
  echo "Quarto CLI is not on PATH: https://quarto.org/docs/get-started/" >&2
  exit 1
fi

exec "${quarto_cli}" preview "${script_dir}/index.qmd"
