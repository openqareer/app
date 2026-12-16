#!/usr/bin/env bash
# B864: ставит на de-1 утреннюю сводку Matomo в Telegram. Идемпотентно:
#  1. /usr/local/lib/openqareer/matomoReport.mjs и юниты openqareer-matomo-report.{service,timer};
#  2. таймер включается ТОЛЬКО если есть /etc/openqareer/matomo-report.env (0600 root) с
#     OPENQAREER_MATOMO_REPORT_TOKEN — токен пользователя Matomo «только просмотр», отдельный от env приложения.
# Бот берётся из /etc/openqareer/openqareer.env (две строки OPENQAREER_TELEGRAM_*), нового бота нет.
# Проверка без отправки: node /usr/local/lib/openqareer/matomoReport.mjs --dry-run
# Откат: systemctl disable --now openqareer-matomo-report.timer; rm юниты, скрипт, daemon-reload.
set -Eeuo pipefail
[[ "${EUID}" -eq 0 ]] || { printf 'run as root\n' >&2; exit 1; }
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly UNIT_DIR=/etc/systemd/system
install -d -o root -g root -m 0755 /usr/local/lib/openqareer
install -o root -g root -m 0644 "$SCRIPT_DIR/matomoReport.mjs" /usr/local/lib/openqareer/matomoReport.mjs
install -o root -g root -m 0644 "$SCRIPT_DIR/openqareer-matomo-report.service" "$UNIT_DIR/openqareer-matomo-report.service"
install -o root -g root -m 0644 "$SCRIPT_DIR/openqareer-matomo-report.timer" "$UNIT_DIR/openqareer-matomo-report.timer"
systemd-analyze verify "$UNIT_DIR/openqareer-matomo-report.service" "$UNIT_DIR/openqareer-matomo-report.timer"
systemctl daemon-reload
if [[ -f /etc/openqareer/matomo-report.env ]]; then
  chown root:root /etc/openqareer/matomo-report.env
  chmod 0600 /etc/openqareer/matomo-report.env
  grep -q '^OPENQAREER_MATOMO_REPORT_TOKEN=.' /etc/openqareer/matomo-report.env ||
    { printf 'no OPENQAREER_MATOMO_REPORT_TOKEN in matomo-report.env\n' >&2; exit 1; }
  systemctl enable --now openqareer-matomo-report.timer
  systemctl list-timers openqareer-matomo-report.timer --no-pager
else
  printf 'timer NOT enabled: missing /etc/openqareer/matomo-report.env\n'
fi
