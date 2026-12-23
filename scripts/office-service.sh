#!/usr/bin/env bash
# Tenebiris Office — production runner for tenebirisoffice.iskandarpratama.com
# Usage: ./scripts/office-service.sh start|stop|restart|status
set -uo pipefail

APP_DIR=/opt/data/work/tenebiris-office
PORT=3005
PIDFILE=$APP_DIR/.office.pid
LOGFILE=/opt/data/cache/tenebiris-office.log
ROUTER_KEY_FILE=/opt/data/services/9router-pro/hermes-key.json

port_pid() {
  curl -s -o /dev/null -m 3 -w '%{http_code}' "http://127.0.0.1:$PORT/" 2>/dev/null
}

start() {
  if [ "$(port_pid)" = "200" ]; then
    echo "already running on :$PORT"
    return 0
  fi
  cd "$APP_DIR" || exit 1
  local key
  key=$(python3 -c "import json;print(json.load(open('$ROUTER_KEY_FILE'))['key'])")
  export PORT="$PORT"
  export HOST=127.0.0.1
  export TENEBIRIS_HERMES_PROFILE=tenebiris
  export TENEBIRIS_9ROUTER_BASE_URL=http://127.0.0.1:20127/v1
  export HERMES_CUSTOM_TENEBIRIS9_IPT_SOLUTIONS_API_KEY="$key"
  export TENEBIRIS_DEFAULT_MODEL=cent/deepseek/deepseek-v4.1-flash
  export HERMES_BIN=/opt/hermes/bin/hermes
  export TENEBIRIS_DATABASE_PATH="$APP_DIR/data/runtime.sqlite"
  mkdir -p "$APP_DIR/data" "$(dirname "$LOGFILE")"
  setsid nohup npm start >>"$LOGFILE" 2>&1 </dev/null &
  echo $! > "$PIDFILE"
  for _ in $(seq 1 30); do
    [ "$(port_pid)" = "200" ] && { echo "started on :$PORT (pid $(cat "$PIDFILE"))"; return 0; }
    sleep 1
  done
  echo "FAILED to start; last log:"; tail -20 "$LOGFILE"; return 1
}

stop() {
  local pid
  pid=$(cat "$PIDFILE" 2>/dev/null || true)
  if [ -n "${pid:-}" ] && kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null || true
    for _ in $(seq 1 20); do kill -0 "$pid" 2>/dev/null || break; sleep 1; done
  fi
  pkill -f "tsx src/server/index.ts" 2>/dev/null || true
  rm -f "$PIDFILE"
  echo "stopped"
}

status() {
  echo "http :$PORT -> $(port_pid)"
  [ -f "$PIDFILE" ] && echo "pid $(cat "$PIDFILE")"
  curl -s -m 8 "http://127.0.0.1:$PORT/api/live/health" | head -c 300
  echo
}

case "${1:-status}" in
  start) start ;;
  stop) stop ;;
  restart) stop; sleep 1; start ;;
  status) status ;;
  *) echo "usage: $0 start|stop|restart|status"; exit 2 ;;
esac
