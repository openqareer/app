# Matomo (stats.openqareer.com), B864

Узел `openqareer-ru-1`, каталог `/opt/openqareer-matomo`. Файлы здесь — копия рабочих, секретов нет
(`.env` лежит только на узле: `MARIADB_ROOT_PASSWORD`, `MARIADB_DATABASE`, `MARIADB_USER`, `MARIADB_PASSWORD`).

- `docker-compose.yml` — версии образов закреплены (`matomo:6.0.0-apache`, `mariadb:11.4.5`). Код Matomo лежит во внешнем
  томе `oq-matomo-code-6-<версия>`; база — в `db_data`.
- `archive.sh` + `openqareer-matomo.cron` — архивация отчётов каждые 10 минут (браузерная архивация выключена в config),
  там же планировщик Matomo: обновление геобазы DB-IP раз в месяц.
- `backup.sh` — ежедневно 03:43: dump базы, проверка восстановления во временной базе, копия `config.ini.php`, хранение 14 дней.
- `oqapi.php` — вызов API Matomo от имени суперпользователя без токена и пароля:
  `docker compose cp oqapi.php matomo:/tmp/ && docker compose cp calls.json matomo:/tmp/calls.json && docker compose exec -T -u www-data matomo php /tmp/oqapi.php /tmp/calls.json`
  (`calls.json`: `[["SitesManager.getSiteFromId", {"idSite":1}]]`).

## Обновление версии

Образ не обновляет код в уже заполненном томе, поэтому на каждую версию создаётся новый том:

1. `./backup.sh` (dump + проверка восстановления) и `docker compose stop matomo` (приём остановлен).
2. `docker volume create oq-matomo-code-<N>-<версия>`; запустить образ новой версии с этим томом, остановить;
   скопировать в том `config/config.ini.php` и `misc/*.mmdb` (геобаза) из прежнего тома, `chown 33:33`.
3. Запустить, `docker exec -u www-data … php console core:update --yes`. Идти по одной минорной ветке
   (5.4.0 → 5.14.3 → 6.0.0), без пропусков.
4. Поменять образ и имя тома в `docker-compose.yml`, `docker compose up -d matomo`, `php console diagnostics:run`.

Откат: `docker compose stop matomo`; в базе `DROP DATABASE matomo; CREATE DATABASE matomo` и залить
dump до обновления (`gunzip -c backups/matomo-<метка>.sql.gz | docker compose exec -T db mariadb …`);
вернуть прежний `docker-compose.yml` и старый том (они остаются 14 дней), `docker compose up -d`.
Схема базы при обновлении необратима, поэтому dump обязателен.

## Что настроено через API и console (не в файлах)

Язык `ru` (`General.default_language`), рубли и Москва для сайта 1, поиск по сайту (`q,search,text,query,keyword`),
отброшены `gclid,fbclid,yclid,ysclid,_openstat,_ga`, неизвестные адреса не принимаются (`openqareer.com`, `www.`),
исключены боты и проверки по User-Agent, браузерная архивация выключена, геобаза DB-IP City Lite (CC BY 4.0, нужна
ссылка на db-ip.com), цели 1–9, сегменты, панель «Главная», сохранённый отчёт на почту без расписания.
Цели воронки кабинета ловят событие `oq_funnel` с действиями `signup_completed`, `resume_uploaded`, `role_selected`,
`vacancy_opened`, `application_sent`, `tariff_chosen`, `payment_succeeded`.
