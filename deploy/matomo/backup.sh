#!/usr/bin/env bash
# Ежедневная копия базы Matomo, проверка восстановления, хранение 14 дней.
set -euo pipefail
umask 077
cd /opt/openqareer-matomo
chmod 700 backups
set -a; . ./.env; set +a
f="backups/matomo-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
docker compose exec -T db sh -c 'exec mariadb-dump -uroot -p"$MARIADB_ROOT_PASSWORD" --single-transaction --routines matomo' | gzip -9 > "$f.tmp"
mv "$f.tmp" "$f"; chmod 600 "$f"
# конфиг Matomo (в томе с кодом, не в базе): без него дамп бесполезен при откате
docker compose exec -T matomo cat /var/www/html/config/config.ini.php > "backups/config-$(date -u +%Y%m%dT%H%M%SZ).ini.php"; chmod 600 backups/config-*.ini.php
find backups -name 'config-*.ini.php' -mtime +14 -delete
# проверка восстановления во временном контейнере с лимитом памяти
name=oq-matomo-restore-check
docker rm -f -v $name >/dev/null 2>&1 || true
docker run -d --name $name --memory 256m -e MARIADB_ROOT_PASSWORD=check -e MARIADB_DATABASE=matomo mariadb:11.4.5 --innodb-buffer-pool-size=32M >/dev/null
trap 'docker rm -f -v $name >/dev/null 2>&1 || true' EXIT
for i in $(seq 1 60); do docker exec $name mariadb -uroot -pcheck -e 'select 1' >/dev/null 2>&1 && break; sleep 2; done
gunzip -c "$f" | docker exec -i $name mariadb -uroot -pcheck matomo
n=$(docker exec $name mariadb -uroot -pcheck -N -e "select count(*) from information_schema.tables where table_schema='matomo'")
if [ "${n:-0}" -lt 1 ] && ! gunzip -c "$f" | grep -q "CREATE TABLE"; then echo "backup ok (Matomo ещё не установлен, база пуста): $f"; exit 0; fi
if [ "${n:-0}" -lt 1 ]; then echo "restore-check FAILED: $f" >&2; exit 1; fi
echo "backup ok: $f, tables after restore: $n"
find backups -name 'matomo-*.sql.gz' -mtime +14 -delete
