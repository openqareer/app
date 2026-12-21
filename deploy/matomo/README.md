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

## Роботы в Matomo (B906)

Сайт «Весь трафик» (отдельный `idSite`, часовой пояс Europe/Moscow; роботы, а позже и суммы людей; сайт 1 с согласием не меняется). Строка на запрос в Matomo не пишется: ClaudeBot делает около 400 тыс. запросов в сутки.

- Приложение (`server/observability/reportedSeoBots.ts`) считает ответы роботам в памяти: робот × раздел × ответ (200, 404, 410, 502 или класс 2xx/3xx/4xx/5xx), раз в 5 минут и при остановке слота пишет сумму в журнал. Адресов и URL в сводке нет. Адрес запроса сравнивается на лету с опубликованными диапазонами (`seoBotRanges.ts`): есть для Google и Apple. Подписавшийся Google/Apple с чужого адреса идёт отдельной категорией «не подтверждён по адресу». Для остальных диапазонов в снимке нет, они считаются по заголовку без проверки адреса (Anthropic и Яндекс диапазонов не публикуют; OpenAI, Bing, Perplexity публикуют, их списки в снимок не загружены).
- `botsToMatomo.mjs` на de-1 (таймер каждые 6 часов: 00:20, 06:20, 12:20, 18:20 МСК) читает сводки из journald (оба слота и перезапуски складываются), считает закрытый день по Москве и отправляет его пачкой событий (≈150 в сутки): категория — робот, действие — раздел, имя — ответ, значение — число запросов. Один посетитель на робота (хеш названия), адресов нет, токена нет: Matomo принимает `cdt` без токена, если он моложе 24 часов (`tracking_requests_require_authentication_when_custom_timestamp_newer_than = 86400`); отметка дня — 23:00 МСК, окно закрывается около 22:50 следующего дня.
- Повтор без удвоения: `/var/lib/openqareer-bots-matomo/state.json`, по дню запись «sending» до запроса и «sent» после. Оборванная отправка (итог неизвестен) автоматически не повторяется, в журнал пишется ВНИМАНИЕ и таймер завершается кодом 1; после проверки в Matomo, что событий дня нет, `node botsToMatomo.mjs --retry-day=ГГГГ-ММ-ДД`. Если соединения с Matomo не было (отказ, DNS), день повторяется сам. День, не отправленный до закрытия окна, помечается «missed» и пишется ВНИМАНИЕ: его догружает `oqtrack.php`.
- Признак переполнения счётчика приложения уходит событием «Служебное / не учтено: переполнение счётчика».
- Подписи для владельца: Google, Яндекс, Bing, Apple, ChatGPT (обучение / поиск / по запросу человека), Claude (сбор / поиск / по запросу человека), Perplexity, Прочие роботы; разделы — Главная, Блог, Гайды, Инструменты, Списки вакансий, Карточки вакансий, Карта сайта, robots.txt, llms.txt, Зарплаты, Прочие страницы; ответы — открылась, переадресация, нет такой (404), удалена (410), отказ (4xx), ошибка сервера (5xx).
- Разделы вне перечня публичных адресов (кабинет, `/api`, неизвестные пути) не считаются.

### Установка (после создания сайта «Весь трафик»)

1. ru-1: создать сайт через `oqapi.php` (`SitesManager.addSite`, `siteName=Весь трафик`, `urls=https://openqareer.com`, `timezone=Europe/Moscow`, `currency=RUB`, `excludeUnknownUrls=0`, `type=website`), записать `idSite`. Для сайта 1 ничего не меняется.
2. de-1: `echo MATOMO_ROBOTS_SITE_ID=<idSite> > /etc/openqareer/matomo-bots.env`, затем `deploy/matomo/bootstrap-matomo-bots.sh` (от root).
3. Проверка: `MATOMO_ROBOTS_SITE_ID=<id> node /usr/local/lib/openqareer/botsToMatomo.mjs --dry-run` (печатает дни и счётчики, ничего не пишет, но создаёт state.json с первым днём — вчера).
4. История: на de-1 `MATOMO_ROBOTS_SITE_ID=<id> node botsToMatomo.mjs --emit-backfill=/root/backfill.json --googlebot-log=/var/log/caddy/googlebot-access.log --before=<вчера>` (до `--before` не включая; последние дни журнала приложения берутся оттуда, Googlebot из Caddy добавляется только за остальные дни; значения счёта Caddy идут по адресам Google, приложения — по User-Agent). Скопировать файл на ru-1 и в контейнер: `docker compose cp oqtrack.php matomo:/tmp/ && docker compose cp backfill.json matomo:/tmp/`; сначала `docker compose exec -T -u www-data matomo php /tmp/oqtrack.php /tmp/backfill.json --check`, потом с `--only-day=<первый день>` для одного дня, потом целиком. День, где у сайта уже есть действия, пропускается. Файл удалить.
5. Панель «Весь трафик»: события по категориям (графики по дням), по действиям и по именам; ссылка на панель сайта 1 (источники визитов: поиск, прямые, ссылки, соцсети, ответы ИИ, кампании). Создание панели и сегментов — через API по согласованию.

### Откат

`systemctl disable --now openqareer-matomo-bots.timer`; удалить юниты `openqareer-matomo-bots.*`, `/usr/local/lib/openqareer/botsToMatomo.mjs`, `/etc/openqareer/matomo-bots.env`, `daemon-reload`. Данные сайта «Весь трафик» удаляются целиком (`SitesManager.deleteSite`); сайт 1 не затронут. Код приложения откатывается обычным откатом слота (счётчики роботов — прежний вид сводки в журнале).

### Не проверено без Matomo

`oqtrack.php` (отключение проверки токена только в памяти, `Tracker::main`) написан по коду Matomo 6.0.0 в контейнере, но в изолированном Matomo не запускался: поэтому шаги `--check` и один день перед полным прогоном обязательны.

## Обход основных страниц (B906, PR 2)

Главный показатель: сколько основных страниц каждый робот получил с ответом 200. «Обойдено не значит в индексе».

- **Список M** — тот же источник, что карта сайта: `staticSitemapUrls()` + `interviewSitemapUrls()` без городов `/vacancies/<город>`, карточек и `/salaries/*` (каталог `/vacancies` и `/vacancies/relocation` входят) (`server/observability/seoMainPages.ts`). Новая статья в реестре увеличивает M сама; убранная страница выходит и из N, и из M (это единственный случай, когда N уменьшается). Приложение пишет список в журнал при старте слота, раз в сутки и при остановке (`seo_crawl_coverage_full`). Сверить M с прод-картой: число путей в `static-1.xml` + `/interview-questions/*` минус вакансии и зарплаты.
- **Что считается обходом:** GET с ответом 200 на страницу из списка. 304, 3xx, 4xx, 5xx и HEAD не считаются; они остаются в суммах по ответам.
- **Подтверждение робота:** Google и Apple — по диапазонам адресов; если адрес не из снимка, а также Яндекс и Bing — обратный DNS с прямой сверкой (`*.googlebot.com|google.com`, `*.applebot.apple.com`, `*.yandex.ru|net|com`, `*.search.msn.com`), асинхронно вне ответа, таймаут 2 с, не более 4 одновременно, кэш по адресу 24 ч, очередь не больше 200. Сбой проверки — «не проверен» и повтор через 5 минут (до 3 раз), не «подделка». Адрес живёт в памяти только до результата проверки. ChatGPT, Claude, Perplexity: диапазонов нет (Claude их не публикует; для OpenAI и Perplexity списки пока не загружены), строка «…, адрес не проверен», в подтверждённые не входят.
- **Накопительное состояние:** `/var/lib/openqareer-bots-matomo/coverage.json` (0600), по роботу: дата начала счёта и страница → день первого обхода. Пары объединяются из пятиминутных сводок и полного списка слота: потеря журнала не стирает накопленное, перезапуск не обнуляет.
- **В Matomo, каждый день по каждому роботу:** категория «Обход: <робот>», действие «Обойдено основных страниц» (значение N на конец дня; имя «с дд.мм» — дата начала счёта), «Всего основных страниц» (M). Для Google, Яндекса и Bing, кроме того, категория «Не обойдено: <робот>», действие = путь, значение 1 (до M×3 строк в сутки, убывает по мере обхода). Порядок на панели: Google, Яндекс, Bing, затем остальные.
- **Начало счёта Google:** из `/var/log/caddy/googlebot-access.log` (с 05.11, только ответы 200 по основным страницам; журнал не различает роботов Google, считаются все адреса Google). У остальных — с первой записи в журнале приложения; дата в имени события.
- **Разовая инициализация** (после PR 2 на проде, до первого дневного запуска): `MATOMO_ROBOTS_SITE_ID=<id> node /usr/local/lib/openqareer/botsToMatomo.mjs --init-coverage --googlebot-log=/var/log/caddy/googlebot-access.log --dry-run` (печатает «с …, обойдено N из M», ничего не пишет), затем то же без `--dry-run`. Контрольная цифра на 21.12 по журналу Caddy: ответ 200 на 5 из 129 страниц (`/`, `/vacancies`, `/faq`, `/tools/resume`, `/legal/terms`); сводка `--init-coverage` должна показать то же.
