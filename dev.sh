#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Użycie: ./dev.sh [opcje ng serve]"
  echo "  front: http://localhost:4200, przebudowuje się po zmianach w web/"
  echo "  serwer: port 8790, restartuje się po zmianach w plikach .py i .jsonl w serwer/"
  exit 0
fi

if [[ -f .env ]]; then
  set -a
  . ./.env
  set +a
fi

PYTHON="${PYTHON:-python3}"
if ! command -v "$PYTHON" >/dev/null 2>&1; then
  echo "Brak $PYTHON. Zainstaluj Pythona 3.9 lub nowszego." >&2
  exit 1
fi
if ! command -v bun >/dev/null 2>&1; then
  echo "Brak Buna. Zainstaluj Buna: https://bun.sh" >&2
  exit 1
fi

(cd web && bun install --frozen-lockfile)

STAMP="$(mktemp)"
SERVER_PID=""
WEB_PID=""

stop() {
  if [[ -n "$1" ]]; then
    kill -TERM -- "-$1" 2>/dev/null || true
    wait "$1" 2>/dev/null || true
  fi
}

cleanup() {
  trap - EXIT
  stop "$SERVER_PID"
  stop "$WEB_PID"
  rm -f "$STAMP"
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

start_server() {
  set -m
  "$PYTHON" -u serwer/server.py 8790 </dev/null &
  SERVER_PID=$!
  set +m
}

start_server

set -m
(cd web && exec bun run start "$@") </dev/null &
WEB_PID=$!
set +m

while kill -0 "$WEB_PID" 2>/dev/null; do
  sleep 1
  if [[ -n "$(find serwer \( -name '*.py' -o -name '*.jsonl' \) -newer "$STAMP" -print)" ]]; then
    touch "$STAMP"
    echo "Zmiana w serwer/, restartuję serwer..."
    stop "$SERVER_PID"
    start_server
  fi
done

STATUS=0
wait "$WEB_PID" || STATUS=$?
exit "$STATUS"
