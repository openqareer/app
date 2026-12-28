#!/usr/bin/env bash
# B865: upload the release archive and activate it, with every wait bounded.
#
# On 15.12 the scp of a release hung for the whole 15 minutes of the job; the
# job was cancelled by its time limit, production stayed on the old release and
# nobody was told. Here every ssh/scp call has a connect timeout, keepalive and
# an outer timeout; the whole step has its own budget that is shorter than the
# job limit, so a failed rollout ends red with one line instead of cancelled.
#
# The host only runs the commands listed in deploy/openqareer-ci-command, so
# nothing here needs a new form of command:
#   - a truncated archive from an earlier attempt cannot be activated:
#     openqareer-activate compares the sha256 of the whole file with the one it
#     is given before it unpacks anything;
#   - an ssh that dropped is always answered with another activation, never
#     accepted because /health already shows the release: the activation
#     switches traffic first, restarts the workers after, and removes the
#     archive last. A finished activation is the pair "release archive is
#     missing" and the release on /health. While an earlier activation still
#     holds its lock the script answers "another deploy or rollback is in
#     progress"; that is waited out and the activation repeated afterwards.
set -uo pipefail

sha="${GITHUB_SHA:?GITHUB_SHA is required}"
checksum="${CHECKSUM:?CHECKSUM is required}"
host="${DEPLOY_HOST:?DEPLOY_HOST is required}"
user="${DEPLOY_USER:?DEPLOY_USER is required}"
archive="${DEPLOY_ARCHIVE:-openqareer-$sha.tar.gz}"
health_url="${DEPLOY_HEALTH_URL:-https://openqareer.com/health}"
budget="${DEPLOY_BUDGET_SECONDS:-780}"
upload_limit="${DEPLOY_UPLOAD_TIMEOUT:-150}"
# Up to 180 s of it may be the wait for memory before the second slot (B901).
activate_limit="${DEPLOY_ACTIVATE_TIMEOUT:-540}"
retry_pause="${DEPLOY_RETRY_PAUSE:-10}"
poll_seconds="${DEPLOY_POLL_SECONDS:-10}"
lock_wait="${DEPLOY_LOCK_WAIT:-120}"
max_uploads=3
max_drops=3

ssh_options=(
  -i "${DEPLOY_SSH_KEY:-$HOME/.ssh/openqareer_deploy}"
  -o IdentitiesOnly=yes
  -o BatchMode=yes
  -o StrictHostKeyChecking=yes
  -o UserKnownHostsFile="${DEPLOY_KNOWN_HOSTS:-$HOME/.ssh/known_hosts}"
  -o ConnectTimeout=20
  -o ServerAliveInterval=10
  -o ServerAliveCountMax=3
)

deadline=$((SECONDS + budget))
step=start
child=""
out_file="$(mktemp)"
trap 'rm -f "$out_file"' EXIT

left() { printf '%s' $((deadline - SECONDS)); }

# cap <seconds>: the wanted limit, cut down to what is left of the budget.
cap() {
  local remaining
  remaining="$(left)"
  if ((remaining < $1)); then printf '%s' "$remaining"; else printf '%s' "$1"; fi
}

# What production answers right now; empty when it does not answer.
health_sha() {
  curl -fsS --max-time 10 -H 'Cache-Control: no-cache' \
    "$health_url?release=$sha" 2>/dev/null || true
}

fail_red() {
  local prod
  prod="$(health_sha)"
  printf '::error::deploy failed: release=%s step=%s reason=%s prod_serving=%s\n' \
    "$sha" "$step" "$1" "${prod:-unreachable}" >&2
  exit 1
}

# A cancel from outside (a person, a runner shutdown) is not a hang: say so.
# shellcheck disable=SC2329 # called through the trap below
on_signal() {
  [[ -z "$child" ]] || kill "$child" 2>/dev/null || true
  printf '::error::deploy interrupted from outside (job cancelled), not a hang: release=%s step=%s\n' \
    "$sha" "$step" >&2
  exit 143
}
trap on_signal TERM INT HUP

# run_bounded <seconds> <command...>: sets rc, prints what the command said.
run_bounded() {
  local limit="$1"
  shift
  timeout -k 5 "$limit" "$@" >"$out_file" 2>&1 &
  child=$!
  wait "$child"
  rc=$?
  child=""
  cat "$out_file"
}

# 124 timeout, 137/143 killed by it, 255 ssh could not talk to the host.
is_transport_failure() {
  case "$1" in 124 | 137 | 143 | 255) return 0 ;; *) return 1 ;; esac
}

upload() {
  local attempt limit
  step=upload
  for ((attempt = 1; attempt <= max_uploads; attempt++)); do
    limit="$(cap "$upload_limit")"
    ((limit >= 10)) || return 1
    run_bounded "$limit" scp -O "${ssh_options[@]}" "$archive" \
      "$user@$host:/srv/openqareer/incoming/$sha.tar.gz"
    if ((rc == 0)); then
      printf 'upload ok attempt=%s\n' "$attempt"
      return 0
    fi
    printf 'upload attempt %s failed rc=%s\n' "$attempt" "$rc"
    ((attempt == max_uploads)) || sleep "$(cap "$retry_pause")"
  done
  return 1
}

done_ok() {
  printf 'release=%s deployed %s\n' "$sha" "$1"
  exit 0
}

((budget > 0)) || {
  step=start
  fail_red "out of time"
}

upload || fail_red "upload failed ${max_uploads} times or no time left"

drops=0
reuploads=0
lock_until=""
while :; do
  step=activate
  limit="$(cap "$activate_limit")"
  ((limit >= 15)) || fail_red "out of time"
  run_bounded "$limit" ssh "${ssh_options[@]}" "$user@$host" \
    /usr/local/bin/openqareer-activate "$sha" "$checksum"
  ((rc == 0)) && done_ok "by activation"
  if is_transport_failure "$rc"; then
    drops=$((drops + 1))
    printf 'activation connection lost rc=%s count=%s\n' "$rc" "$drops"
    ((drops < max_drops)) ||
      fail_red "activation not confirmed after ${max_drops} lost connections"
    sleep "$(cap "$retry_pause")"
    continue
  fi
  if grep -q 'another deploy or rollback is in progress' "$out_file"; then
    [[ -n "$lock_until" ]] || lock_until=$((SECONDS + $(cap "$lock_wait")))
    ((SECONDS < lock_until)) ||
      fail_red "the host lock is still held by another activation after ${lock_wait} s"
    printf 'another activation holds the lock, waiting\n'
    sleep "$poll_seconds"
    continue
  fi
  lock_until=""
  if grep -q 'release archive is missing' "$out_file"; then
    if [[ "$(health_sha)" == "$sha" ]]; then
      done_ok "(an earlier activation already finished: archive consumed, release live)"
    fi
    reuploads=$((reuploads + 1))
    ((reuploads <= max_uploads)) || fail_red "archive keeps disappearing from the host"
    printf 'archive is gone on the host and the release is not live, uploading again\n'
    upload || fail_red "upload failed ${max_uploads} times or no time left"
    continue
  fi
  fail_red "activation refused rc=$rc: $(tail -n 1 "$out_file" | tr -d '\r')"
done
