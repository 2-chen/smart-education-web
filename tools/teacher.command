#!/bin/zsh
cd "${0:A:h:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! curl -fsS --noproxy '*' http://127.0.0.1:8786/api/status >/dev/null 2>&1; then
  [[ -f studio.local ]] && source ./studio.local
  node --use-env-proxy --env-file-if-exists="${SAIL_ENV:-.env}" tools/studio.mjs &
  CHILD_PID=$!
  trap 'kill "$CHILD_PID" 2>/dev/null || true' EXIT
  sleep 1
fi
node tools/teacher.mjs
