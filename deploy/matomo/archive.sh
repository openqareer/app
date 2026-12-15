#!/usr/bin/env bash
# Архивация отчётов Matomo по cron (браузерная архивация отключается в настройках).
cd /opt/openqareer-matomo
[ "$(docker compose exec -T matomo test -f config/config.ini.php && echo y)" = "y" ] || exit 0
exec docker compose exec -T -u www-data matomo php console core:archive --url=https://stats.openqareer.com/
