#!/usr/bin/env bash
# B1011: a separate restricted proxy through which the app opens employer forms.
# Its own user, key, config and unit; the LinkedIn tunnel is not read or touched.
# Run as root from a checkout of the repository; safe to run again.
#   deploy/bootstrap-forms-tunnel.sh             install or update
#   deploy/bootstrap-forms-tunnel.sh --rollback  remove everything it added
# The running site sees the new values after its next ordinary release.
set -Eeuo pipefail
umask 077

[[ "${EUID}" -eq 0 ]] || { printf 'run as root\n' >&2; exit 1; }

# The administrator's login is not this script's to change: it starts only from a valid sshd.
sshd -t || { printf 'sshd configuration is already invalid, nothing changed\n' >&2; exit 1; }

readonly HERE="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly HOSTS_JSON="$HERE/../shared/formTunnelHosts.json"
readonly BUILD_CONFIG="$HERE/forms-tunnel-config.py"
readonly ENV_FILE="/etc/openqareer/openqareer.env"
readonly USER_NAME="openqareer-forms"
readonly USER_HOME="/var/lib/openqareer-forms"
readonly CLIENT_KEY="/etc/openqareer/forms-tunnel-client-ed25519"
readonly CONFIG="/etc/sing-box/openqareer-forms.json"
readonly SECRET="/etc/sing-box/openqareer-forms-proxy.env"
readonly UNIT="openqareer-forms-tunnel.service"
readonly UNIT_FILE="/etc/systemd/system/$UNIT"
readonly PORT=18082
# Platforms that do not open from the candidate's network anyway: on from the start.
# The rest are switched on one by one, as their resume upload is proven.
readonly ON_FIRST="smartrecruiters paylocity dayforce breezy"
readonly RELEASE_LOCK="/srv/openqareer/.deploy.lock"
readonly SSHD_FILE="/etc/ssh/sshd_config.d/openqareer-forms.conf"
readonly LINKEDIN_PORT=18081
readonly ENV_PREFIX="OPENQAREER_FORMS_TUNNEL_"
readonly BACKUP="/var/backups/openqareer-forms-tunnel/$(date -u +%Y%m%dT%H%M%SZ)"
readonly TEMP_DIR="$(mktemp -d)"

preflight_pid=""
changed=""
env_copied=""

stop_preflight() {
  [[ -z "$preflight_pid" ]] || kill "$preflight_pid" 2>/dev/null || true
  preflight_pid=""
}

# Removes every line this script owns; the file is rewritten whole, so a copy of it
# as it was, once a run, stays beside it.
drop_env_values() {
  if [[ -z "$env_copied" ]]; then
    cp -p "$ENV_FILE" "$ENV_FILE.bak-$(date -u +%Y%m%dT%H%M%SZ)"
    env_copied="yes"
  fi
  awk -v prefix="$ENV_PREFIX" 'index($0, prefix) != 1' "$ENV_FILE" > "$TEMP_DIR/env"
  install -o root -g openqareer-deploy -m 0640 "$TEMP_DIR/env" "$ENV_FILE"
}

# Access goes first: the key, the account and its live sessions, then the rest.
remove_all() {
  rm -f -- "$USER_HOME/.ssh/authorized_keys"
  if id "$USER_NAME" >/dev/null 2>&1; then
    usermod --lock --expiredate 1 "$USER_NAME"
    pkill -KILL -u "$USER_NAME" || true
    sleep 1
    userdel --remove "$USER_NAME"
  fi
  systemctl disable --now "$UNIT" 2>/dev/null || true
  rm -f -- "$UNIT_FILE" "$CONFIG" "$SECRET" "$CLIENT_KEY" "$CLIENT_KEY.pub" "$SSHD_FILE"
  systemctl daemon-reload
  systemctl reload ssh
  drop_env_values
}

# A failed update returns to the files that worked; a failed install leaves nothing.
restore_previous() {
  if [[ -f "$BACKUP/unit" ]]; then
    cp -p "$BACKUP/unit" "$UNIT_FILE"
    cp -p "$BACKUP/config" "$CONFIG"
    drop_env_values
    cat "$BACKUP/env" >> "$ENV_FILE"
    if [[ -f "$BACKUP/sshd" ]]; then cp -p "$BACKUP/sshd" "$SSHD_FILE"; else rm -f -- "$SSHD_FILE"; fi
    sshd -t && systemctl reload ssh
    systemctl daemon-reload
    systemctl restart "$UNIT"
  else
    remove_all
  fi
}

finish() {
  local -r status=$?
  stop_preflight
  if [[ $status -ne 0 && -n "$changed" ]]; then
    printf 'forms_tunnel=failed, returning to the previous state\n' >&2
    restore_previous || printf 'forms_tunnel=restore_failed, run --rollback\n' >&2
  fi
  rm -rf -- "$TEMP_DIR"
}
trap finish EXIT
# A dropped SSH session must end as a failure, or the previous state is not returned.
trap 'exit 1' HUP INT TERM

# A release reads and rewrites the same env file.
exec 9>>"$RELEASE_LOCK"
flock -n 9 || { printf 'a deploy or rollback is in progress, nothing changed\n' >&2; exit 1; }

if [[ "${1:-}" == "--rollback" ]]; then
  remove_all
  printf 'forms_tunnel=removed\n'
  exit 0
fi

# With such a list the new account could not log in.
effective="$(sshd -T -C user=openqareer-forms,host=x,addr=203.0.113.5)" || { printf 'sshd -T failed, nothing changed\n' >&2; exit 1; }
! grep -Eiq '^(allowusers|allowgroups) ' <<<"$effective" || { printf 'sshd allows only listed logins, nothing changed\n' >&2; exit 1; }

[[ -f "$HOSTS_JSON" && -f "$BUILD_CONFIG" ]] || { printf 'run from a repository checkout\n' >&2; exit 1; }
command -v python3 >/dev/null || { printf 'python3 is missing\n' >&2; exit 1; }
[[ -x /usr/local/bin/sing-box ]] || { printf 'sing-box is missing\n' >&2; exit 1; }

install -d -m 0700 "$BACKUP"
[[ ! -f "$UNIT_FILE" ]] || cp -p "$UNIT_FILE" "$BACKUP/unit"
[[ ! -f "$CONFIG" ]] || cp -p "$CONFIG" "$BACKUP/config"
[[ ! -f "$SSHD_FILE" ]] || cp -p "$SSHD_FILE" "$BACKUP/sshd"
# Only this script's own lines: the rest of the production env is not copied anywhere.
awk -v prefix="$ENV_PREFIX" 'index($0, prefix) == 1' "$ENV_FILE" > "$BACKUP/env"
changed="yes"

id "$USER_NAME" >/dev/null 2>&1 || useradd --system --user-group --home-dir "$USER_HOME" --create-home --shell /usr/sbin/nologin "$USER_NAME"
install -d -o "$USER_NAME" -g "$USER_NAME" -m 0700 "$USER_HOME/.ssh"
[[ -f "$CLIENT_KEY" ]] || ssh-keygen -q -t ed25519 -N '' -C openqareer-forms-tunnel -f "$CLIENT_KEY"
# `restrict` and `permitopen` alone still allow listening on the server and forwarding
# to its Unix sockets; sshd forbids both for this account only.
cat > "$TEMP_DIR/sshd.conf" <<SSHD
Match User $USER_NAME
    AllowTcpForwarding local
    PermitOpen 127.0.0.1:$PORT
    PermitListen none
    AllowStreamLocalForwarding no
    GatewayPorts no
    PermitTTY no
    X11Forwarding no
    AllowAgentForwarding no
    MaxSessions 0
    ClientAliveInterval 30
    ClientAliveCountMax 3
Match all
SSHD
grep -Eq '^Include /etc/ssh/sshd_config.d/' /etc/ssh/sshd_config || { printf 'sshd_config.d is not included\n' >&2; exit 1; }
install -o root -g root -m 0644 "$TEMP_DIR/sshd.conf" "$SSHD_FILE"
sshd -t
systemctl reload ssh
# The key forwards to the forms proxy and to nothing else.
printf 'restrict,port-forwarding,permitopen="127.0.0.1:%s" %s\n' "$PORT" "$(<"$CLIENT_KEY.pub")" > "$TEMP_DIR/authorized_keys"
install -o "$USER_NAME" -g "$USER_NAME" -m 0600 "$TEMP_DIR/authorized_keys" "$USER_HOME/.ssh/authorized_keys"

if [[ ! -f "$SECRET" ]]; then
  printf 'USERNAME=oqf_%s\nPASSWORD=%s\n' "$(openssl rand -hex 8)" "$(openssl rand -hex 32)" > "$TEMP_DIR/proxy.env"
  install -D -o root -g root -m 0600 "$TEMP_DIR/proxy.env" "$SECRET"
fi
FORMS_USERNAME="$(awk -F= '$1 == "USERNAME" { print $2; exit }' "$SECRET")"
FORMS_PASSWORD="$(awk -F= '$1 == "PASSWORD" { print $2; exit }' "$SECRET")"
export FORMS_USERNAME FORMS_PASSWORD

# The server's own addresses are never a destination.
read -r -a own_addresses <<< "$(ip -o addr show scope global | awk '{ sub(/\/.*/, "", $4); print $4 }' | tr '\n' ' ')"
[[ ${#own_addresses[@]} -gt 0 ]] || { printf 'own addresses not found\n' >&2; exit 1; }
python3 "$BUILD_CONFIG" "$HOSTS_JSON" "$PORT" "${own_addresses[@]}" > "$TEMP_DIR/config.json"
install -D -o root -g nogroup -m 0640 "$TEMP_DIR/config.json" "$CONFIG"
/usr/local/bin/sing-box check -c "$CONFIG"

cat > "$TEMP_DIR/unit" <<UNIT
[Unit]
Description=OpenQareer restricted proxy for employer forms
After=network-online.target ssh.service
Wants=network-online.target

[Service]
Type=simple
User=nobody
Group=nogroup
ExecStart=/usr/local/bin/sing-box run -c $CONFIG
Restart=on-failure
RestartSec=2s
TimeoutStopSec=5s
MemoryMax=256M
TasksMax=256
LimitNOFILE=4096
NoNewPrivileges=true
PrivateDevices=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=strict
RestrictSUIDSGID=true

[Install]
WantedBy=multi-user.target
UNIT
install -o root -g root -m 0644 "$TEMP_DIR/unit" "$UNIT_FILE"
systemctl daemon-reload
systemctl enable "$UNIT"
systemctl restart "$UNIT"
sleep 1
systemctl is-active --quiet "$UNIT"

# Checks through the same chain the app uses: SSH with the forms key, then the proxy.
host_key="$(awk '{ print $1 " " $2 }' /etc/ssh/ssh_host_ed25519_key.pub)"
start_preflight() { # listen_port proxy_port password [ssh_user ssh_key]
  cat > "$TEMP_DIR/preflight-$1.json" <<JSON
{
  "log": { "level": "error" },
  "inbounds": [{ "type": "http", "listen": "127.0.0.1", "listen_port": $1 }],
  "outbounds": [
    { "type": "ssh", "tag": "ssh-out", "server": "127.0.0.1", "server_port": 22, "user": "${4:-$USER_NAME}", "private_key_path": "${5:-$CLIENT_KEY}", "host_key": ["$host_key"], "host_key_algorithms": ["ssh-ed25519"] },
    { "type": "http", "tag": "proxy-out", "server": "127.0.0.1", "server_port": $2, "username": "$FORMS_USERNAME", "password": "$3", "detour": "ssh-out" }
  ],
  "route": { "final": "proxy-out" }
}
JSON
  /usr/local/bin/sing-box run -c "$TEMP_DIR/preflight-$1.json" > "$TEMP_DIR/preflight.log" 2>&1 &
  preflight_pid=$!
  sleep 1
}
# CONNECT for plain http too: otherwise the refusal comes back as an error page and curl
# reports success.
reaches() { curl --silent --max-time 15 --proxytunnel --proxy "http://127.0.0.1:$1" --output /dev/null "$2"; }
must_pass() { reaches "$1" "$2" || { printf 'check failed, not reachable: %s\n' "$2" >&2; exit 1; }; }
must_fail() { ! reaches "$1" "$2" || { printf 'check failed, reachable: %s\n' "$3" >&2; exit 1; }; }

start_preflight 11883 "$PORT" "$FORMS_PASSWORD"
must_pass 11883 https://boards.greenhouse.io/
must_pass 11883 https://www.recaptcha.net/recaptcha/api.js
for url in https://example.com/ https://www.linkedin.com/ https://notgreenhouse.io/ \
  http://boards.greenhouse.io/ https://boards.greenhouse.io:22/ https://127.0.0.1/ https://169.254.169.254/; do
  must_fail 11883 "$url" "$url"
done
for address in "${own_addresses[@]}"; do
  [[ "$address" == *:* ]] && address="[$address]"
  must_fail 11883 "https://$address/" own_address
done
stop_preflight

start_preflight 11884 "$PORT" wrong-password
must_fail 11884 https://boards.greenhouse.io/ wrong_password
stop_preflight
# The forms key must not reach the LinkedIn proxy.
start_preflight 11885 "$LINKEDIN_PORT" "$FORMS_PASSWORD"
must_fail 11885 https://www.linkedin.com/ forms_key_reaches_linkedin
grep -qi 'administratively prohibited\|open failed\|rejected' "$TEMP_DIR/preflight.log" || {
  printf 'check failed: the forms key was not refused port %s\n' "$LINKEDIN_PORT" >&2
  exit 1
}
stop_preflight
# The account may not listen on the server nor reach its Unix sockets.
for forward in "-R 127.0.0.1:0:127.0.0.1:22" "-R /tmp/openqareer-forms-check.$$.sock:127.0.0.1:22"; do
  # shellcheck disable=SC2086
  if timeout 8 ssh -i "$CLIENT_KEY" -o BatchMode=yes -o StrictHostKeyChecking=no \
    -o UserKnownHostsFile=/dev/null -o ExitOnForwardFailure=yes $forward \
    -N "$USER_NAME@127.0.0.1" >/dev/null 2>&1; then status=0; else status=$?; fi
  # 124 means the session stayed open with the forward accepted.
  [[ $status -ne 124 && $status -ne 0 ]] || { printf 'check failed: remote forwarding allowed\n' >&2; exit 1; }
done
# Nor the LinkedIn key this proxy. Its files are only read.
if [[ -f /etc/openqareer/desktop-tunnel-client-ed25519 ]]; then
  start_preflight 11886 "$PORT" "$FORMS_PASSWORD" openqareer-tunnel /etc/openqareer/desktop-tunnel-client-ed25519
  must_fail 11886 https://boards.greenhouse.io/ linkedin_key_reaches_forms
  stop_preflight
fi

# Values for the site; nothing here is printed. A switch set by hand stays.
switch_line="$(awk -v key="${ENV_PREFIX}DISABLED=" 'index($0, key) == 1' "$ENV_FILE")"
[[ -n "$switch_line" ]] || switch_line="${ENV_PREFIX}DISABLED=$(python3 -c '
import json, sys
names = json.load(open(sys.argv[1], encoding="utf-8"))["platforms"]
print(",".join(n for n in names if n not in sys.argv[2].split()))' "$HOSTS_JSON" "$ON_FIRST")"
others() { awk -v prefix="$ENV_PREFIX" 'index($0, prefix) != 1' "$1"; }
others "$ENV_FILE" > "$TEMP_DIR/others"
drop_env_values
{
  printf '%s\n' "$switch_line"
  printf '%sSSH_USER=%s\n' "$ENV_PREFIX" "$USER_NAME"
  printf '%sSSH_PRIVATE_KEY_BASE64=%s\n' "$ENV_PREFIX" "$(base64 -w 0 "$CLIENT_KEY")"
  printf '%sPROXY_USERNAME=%s\n' "$ENV_PREFIX" "$FORMS_USERNAME"
  printf '%sPROXY_PASSWORD=%s\n' "$ENV_PREFIX" "$FORMS_PASSWORD"
} >> "$ENV_FILE"
chown root:openqareer-deploy "$ENV_FILE"
chmod 0640 "$ENV_FILE"
cmp -s "$TEMP_DIR/others" <(others "$ENV_FILE") || { printf 'check failed: other env lines changed\n' >&2; exit 1; }

printf 'forms_tunnel=ready port=%s backup=%s\n' "$PORT" "$BACKUP"
