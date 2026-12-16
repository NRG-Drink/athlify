#!/usr/bin/env bash
# Runs the Playwright journeys against a throwaway Compose stack with an empty database.
# Arguments are passed to `playwright test`. Reports are written to artifacts/e2e/.
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$root"

# One Compose project per checkout, apart from the developer's own stack and other worktrees.
project="athlify-e2e-$(printf '%s' "$root" | cksum | cut -d' ' -f1)"
runner="$project-runner"
artifacts="$root/artifacts/e2e"

random_hex() { od -An -tx1 -N"$1" /dev/urandom | tr -d ' \n'; }

POSTGRES_PASSWORD=$(random_hex 24)
JWT_SIGNING_KEY=$(random_hex 32)
export POSTGRES_PASSWORD JWT_SIGNING_KEY
export POSTGRES_DB=athlify
export POSTGRES_USER=athlify
export WAHOO_ENCRYPTION_KEY=
export TRUST_FORWARDED_HEADERS=false
export SIGN_IN_MAX_FAILURES_PER_ACCOUNT=5
export SIGN_IN_MAX_FAILURES_PER_ADDRESS=30
export SIGN_IN_WINDOW_MINUTES=15

# /dev/null keeps the developer's .env out of the run.
compose() {
  docker compose --project-name "$project" --env-file /dev/null \
    --file compose.yaml --file compose.e2e.yaml --profile e2e "$@"
}

remove_stack() {
  docker rm --force "$runner" >/dev/null 2>&1 || true
  compose down --volumes --remove-orphans
}

finish() {
  local status=$?
  if [ "$status" -ne 0 ]; then
    compose logs --no-color >"$artifacts/compose.log" 2>&1 || true
  fi
  remove_stack >/dev/null 2>&1 || true
  exit "$status"
}

rm -rf "$artifacts"
mkdir -p "$artifacts"
trap finish EXIT

remove_stack
compose build
compose up --detach --wait app

token=$(compose logs --no-color --no-log-prefix app |
  sed -n 's/.*first Administrator: \([A-Za-z0-9_-]\{43\}\) The token.*/\1/p' |
  tail -n 1)
if [ -z "$token" ]; then
  echo "No setup token in the application log." >&2
  compose logs app >&2
  exit 1
fi

status=0
compose run --no-TTY --name "$runner" --env E2E_SETUP_TOKEN="$token" --env CI="${CI:-}" e2e "$@" || status=$?

docker cp "$runner:/repo/src/e2e/playwright-report" "$artifacts/" >/dev/null 2>&1 || true
docker cp "$runner:/repo/src/e2e/test-results" "$artifacts/" >/dev/null 2>&1 || true
exit "$status"
