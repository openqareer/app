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

## Утренняя сводка в Telegram (B864)

Раз в день в 09:30 МСК владельцу приходит сводка: посетители и визиты за вчера с сравнением с тем же днём неделей раньше, три главных источника, шаги воронки (регистрация, резюме, отклик, оплата), ссылка на панель. По понедельникам вместо дневной — итог недели. Только агрегаты, без персональных данных.

- Работает на de-1: с ru-1 Telegram недоступен, бот владельца (`OPENQAREER_TELEGRAM_*` в `/etc/openqareer/openqareer.env`) уже там.
- Читает Matomo по HTTPS пользователем `reports` (только просмотр, сайт 1). Токен лежит в отдельном `/etc/openqareer/matomo-report.env` (0600 root, `OPENQAREER_MATOMO_REPORT_TOKEN`), не в env приложения; уходит в теле POST и в журнал не пишется.
- Если Matomo не ответил или отчёт вернул ошибку, приходит сообщение «Сводку получить не удалось», а не нули. Ноль визитов пишется как «За период визитов нет».
- Установка: `deploy/matomo/bootstrap-matomo-report.sh` на de-1 (копирует скрипт и юниты; таймер включает только при наличии файла токена). Проверка без отправки: `node /usr/local/lib/openqareer/matomoReport.mjs --dry-run` (печатает сообщение, токен не печатается).
- Откат: `systemctl disable --now openqareer-matomo-report.timer`, удалить юниты и скрипт.

## Почта Matomo (B864)

Matomo на ru-1 шлёт письма через SMTP Resend (`smtp.resend.com:465`, ssl, логин `resend`). Пароль — отдельный ключ Resend «только отправка», ограниченный доменом openqareer.com; общий ключ приложения на ru-1 не хранится. Ключ записан только в `config.ini.php` Matomo (0600) и в `~/.openqareer/openqareer.env` владельца (`OPENQAREER_MATOMO_SMTP_KEY`). Отправитель задаётся в `[General] noreply_email_address`; из консоли Matomo отправитель надо указывать явно.
