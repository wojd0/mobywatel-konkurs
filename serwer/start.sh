#!/usr/bin/env bash
# Uruchamia serwer bez Dockera: wczytuje .env, w razie potrzeby buduje front i startuje serwer Pythona.
# Użycie: serwer/start.sh [--build] [port]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

BUILD=0
ARGS=()
for arg in "$@"; do
  case "$arg" in
    --build) BUILD=1 ;;
    -h|--help)
      echo "Użycie: serwer/start.sh [--build] [port]"
      echo "  --build  zbuduj front przed startem, nawet jeśli build już jest"
      echo "  port     port serwera (domyślnie PORT z .env albo 8790)"
      exit 0 ;;
    *) ARGS+=("$arg") ;;
  esac
done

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
if ! "$PYTHON" -c 'import sys; sys.exit(sys.version_info < (3, 9))'; then
  echo "Serwer wymaga Pythona 3.9 lub nowszego, a $PYTHON to $("$PYTHON" -V 2>&1)." >&2
  exit 1
fi

WEB_DIR="${WEB_ROOT:-${MOCKUP:-$ROOT/web/dist/mobywatel/browser}}"
if [[ $BUILD -eq 1 || ! -f "$WEB_DIR/index.html" ]]; then
  if [[ -n "${WEB_ROOT:-}${MOCKUP:-}" && $BUILD -eq 0 ]]; then
    echo "Brak index.html w $WEB_DIR (WEB_ROOT)." >&2
    exit 1
  fi
  if ! command -v bun >/dev/null 2>&1; then
    echo "Brak zbudowanego frontu i brak Buna. Zainstaluj Buna: https://bun.sh" >&2
    exit 1
  fi
  echo "Buduję front..."
  (cd web && bun install --frozen-lockfile && bun run build)
fi

exec "$PYTHON" serwer/server.py ${ARGS[@]+"${ARGS[@]}"}
