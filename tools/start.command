#!/bin/zsh
cd "${0:A:h:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
[[ -f studio.local ]] && source ./studio.local
if ! curl -fsS --noproxy '*' http://127.0.0.1:8786/api/status >/dev/null 2>&1; then
  (sleep 1; open http://127.0.0.1:8786/) &
  exec node --use-env-proxy --env-file-if-exists="${SAIL_ENV:-.env}" tools/studio.mjs
else
  open http://127.0.0.1:8786/
fi
