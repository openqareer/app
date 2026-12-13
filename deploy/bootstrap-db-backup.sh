#!/usr/bin/env bash
# B777: ночные зашифрованные копии базы в S3 Cloud.ru (данные — каждую ночь, вся база — по
# воскресеньям). Идемпотентно:
#  1. пакеты age, rclone, zstd (только недостающие);
#  2. скрипты /usr/local/sbin/openqareer-db-backup и -restore-drill; в /usr/local/lib/openqareer —
#     ротация, поток полной копии, копия незаменимых данных и список таблиц, собираемых заново;
#  3. публичный ключ age /etc/openqareer/backup-age.pub (закрытый — только у владельца);
#  4. openqareer-db-backup.service + .timer (02:30 МСК), timer enable --now.
# Секреты S3 кладутся отдельно в /etc/openqareer/backup.env (0600 root): CLOUDRU_PROJECT_ID,
# CLOUDRU_S3_KEY_ID, CLOUDRU_S3_KEY_SECRET. Без файла таймер не включается.
#  5. openqareer-host-sync.service + .timer: раз в 15 минут ставит этот же набор из main
#     репозитория, если deploy/ изменился. Первый запуск этого скрипта — вручную от root.
# Откат: systemctl disable --now openqareer-host-sync.timer openqareer-db-backup.timer; rm юниты, скрипт, daemon-reload.
set -Eeuo pipefail

[[ "${EUID}" -eq 0 ]] || { printf 'run as root\n' >&2; exit 1; }

readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly UNIT_DIR=/etc/systemd/system

# Вызывается с `|| true` и `&&`, где errexit выключен: сбой копирования завершает скрипт явно.
# Через временный файл и mv: рабочий файл не остаётся обрезанным.
install_if_changed() {
  local -r candidate="$1" target="$2" mode="$3"
  if ! cmp -s "$candidate" "$target" 2>/dev/null; then
    install -o root -g root -m "$mode" "$candidate" "$target.oqnew" || exit 1
    mv -f -- "$target.oqnew" "$target" || exit 1
    return 0
  fi
  return 1
}

missing=()
for tool in age rclone zstd; do command -v "$tool" >/dev/null || missing+=("$tool"); done
if (( ${#missing[@]} )); then
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends "${missing[@]}"
fi

[[ -f /etc/openqareer/backup.env ]] || { printf 'missing /etc/openqareer/backup.env\n' >&2; exit 1; }
chown root:root /etc/openqareer/backup.env
chmod 0600 /etc/openqareer/backup.env

install -d -o root -g root -m 0755 /usr/local/lib/openqareer
install -d -o root -g root -m 0700 /var/lib/openqareer-backup
changed=0
install_if_changed "$SCRIPT_DIR/openqareer-db-backup" /usr/local/sbin/openqareer-db-backup 0755 || true
install_if_changed "$SCRIPT_DIR/openqareer-db-restore-drill" /usr/local/sbin/openqareer-db-restore-drill 0755 || true
install_if_changed "$SCRIPT_DIR/dbBackupRotation.mjs" /usr/local/lib/openqareer/dbBackupRotation.mjs 0644 || true
install_if_changed "$SCRIPT_DIR/dbBackupStream.mjs" /usr/local/lib/openqareer/dbBackupStream.mjs 0644 || true
install_if_changed "$SCRIPT_DIR/dbBackupUserData.mjs" /usr/local/lib/openqareer/dbBackupUserData.mjs 0644 || true
install_if_changed "$SCRIPT_DIR/db-backup-recollectable.txt" /usr/local/lib/openqareer/db-backup-recollectable.txt 0644 || true
install_if_changed "$SCRIPT_DIR/backup-age.pub" /etc/openqareer/backup-age.pub 0644 || true
install_if_changed "$SCRIPT_DIR/openqareer-db-backup.service" "$UNIT_DIR/openqareer-db-backup.service" 0644 && changed=1
install_if_changed "$SCRIPT_DIR/openqareer-db-backup.timer" "$UNIT_DIR/openqareer-db-backup.timer" 0644 && changed=1

systemd-analyze verify "$UNIT_DIR/openqareer-db-backup.service" "$UNIT_DIR/openqareer-db-backup.timer"
# Безусловно: при повторе после сбоя юниты уже на месте (changed=0), а systemd их ещё не перечитал.
systemctl daemon-reload
systemctl enable --now openqareer-db-backup.timer
systemctl list-timers openqareer-db-backup.timer --no-pager
# Синхронизация — последней: если что-то выше не прошло, на хосте остаётся прежняя, рабочая.
install_if_changed "$SCRIPT_DIR/openqareer-host-sync" /usr/local/sbin/openqareer-host-sync 0755 || true
for unit in openqareer-host-sync.service openqareer-host-sync.timer; do
  install_if_changed "$SCRIPT_DIR/$unit" "$UNIT_DIR/$unit" 0644 && changed=1
done
systemd-analyze verify "$UNIT_DIR/openqareer-host-sync.service" "$UNIT_DIR/openqareer-host-sync.timer"
systemctl daemon-reload
systemctl enable --now openqareer-host-sync.timer
printf 'units_changed=%s\n' "$changed"
