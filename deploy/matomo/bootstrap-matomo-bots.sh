#!/usr/bin/env bash
# B906: ставит на de-1 суточную отправку запросов роботов в Matomo. Идемпотентно:
#  1. /usr/local/lib/openqareer/botsToMatomo.mjs и юниты openqareer-matomo-bots.{service,timer};
#  2. таймер включается ТОЛЬКО если есть /etc/openqareer/matomo-bots.env (0600 root) со строкой
#     MATOMO_ROBOTS_SITE_ID=<номер сайта «Роботы»>. Токены не нужны.
# Проверка без записи: MATOMO_ROBOTS_SITE_ID=N node /usr/local/lib/openqareer/botsToMatomo.mjs --dry-run
# Откат: systemctl disable --now openqareer-matomo-bots.timer; rm юниты, botsToMatomo.mjs, botsCoverage.mjs, botsPeople.mjs, daemon-reload;
#        состояние /var/lib/openqareer-bots-matomo можно удалить (дни тогда отправятся заново: сначала удалить сайт «Роботы» в Matomo).
set -Eeuo pipefail
[[ "${EUID}" -eq 0 ]] || { printf 'run as root\n' >&2; exit 1; }
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly UNIT_DIR=/etc/systemd/system
install -d -o root -g root -m 0755 /usr/local/lib/openqareer
install -o root -g root -m 0644 "$SCRIPT_DIR/botsToMatomo.mjs" /usr/local/lib/openqareer/botsToMatomo.mjs
install -o root -g root -m 0644 "$SCRIPT_DIR/botsCoverage.mjs" /usr/local/lib/openqareer/botsCoverage.mjs
install -o root -g root -m 0644 "$SCRIPT_DIR/botsPeople.mjs" /usr/local/lib/openqareer/botsPeople.mjs
install -o root -g root -m 0644 "$SCRIPT_DIR/openqareer-matomo-bots.service" "$UNIT_DIR/openqareer-matomo-bots.service"
install -o root -g root -m 0644 "$SCRIPT_DIR/openqareer-matomo-bots.timer" "$UNIT_DIR/openqareer-matomo-bots.timer"
systemd-analyze verify "$UNIT_DIR/openqareer-matomo-bots.service" "$UNIT_DIR/openqareer-matomo-bots.timer"
systemctl daemon-reload
if [[ -f /etc/openqareer/matomo-bots.env ]]; then
  chown root:root /etc/openqareer/matomo-bots.env
  chmod 0600 /etc/openqareer/matomo-bots.env
  grep -Eq '^MATOMO_ROBOTS_SITE_ID=[1-9][0-9]*$' /etc/openqareer/matomo-bots.env ||
    { printf 'no MATOMO_ROBOTS_SITE_ID=<number> in matomo-bots.env\n' >&2; exit 1; }
  systemctl enable --now openqareer-matomo-bots.timer
  systemctl list-timers openqareer-matomo-bots.timer --no-pager
else
  printf 'timer NOT enabled: missing /etc/openqareer/matomo-bots.env\n'
fi
