# shellcheck shell=bash
# Выкат без простоя (B705): два экземпляра openqareer-static@<порт>.service на
# 3210 и 3211. Caddy смотрит на один из них через сниппет UPSTREAM_FILE;
# новый релиз поднимается на свободном порту, проверяется по /health и только
# потом получает трафик. Подключается из openqareer-activate и
# openqareer-rollback; сам по себе ничего не делает.
#
# Переопределения через OPENQAREER_* нужны тестам. Скрипты запускает
# openqareer-deploy без sudo, поэтому подмена путей не даёт ему прав сверх
# своих: всё привилегированное идёт через sudo с точными аргументами.

readonly SLOT_PORTS=(3210 3211)
readonly LEGACY_SERVICE=openqareer-static.service
readonly UPSTREAM_FILE="${OPENQAREER_UPSTREAM_FILE:-/etc/caddy/openqareer-upstream.caddy}"
readonly UPSTREAM_HELPER=/usr/local/bin/openqareer-upstream
# Сервер под нагрузкой стартует 34-43 с и дольше (B701); окно считается по часам.
readonly HEALTH_WINDOW_SECONDS="${OPENQAREER_HEALTH_WINDOW_SECONDS:-180}"
# Запросы, принятые старым экземпляром до переключения (потоки консультанта),
# успевают закончиться, прежде чем он получит SIGTERM.
readonly DRAIN_SECONDS="${OPENQAREER_DRAIN_SECONDS:-20}"
# Тёплый резерв (B705-2): прежний экземпляр живёт ещё 10 минут вторым upstream
# Caddy, а openqareer-reserve@<новый порт> следит за новым. Релиз со сменой
# схемы базы кладёт в архив файл-маркер, и резерв не держится.
readonly NO_RESERVE_MARKER=no-warm-reserve
# Незаконченный откат: «куда откуда». Без него повтор вернул бы сайт на сломанный релиз.
readonly ROLLBACK_MARK=.rollback-unfinished
readonly WORKER_SETTLE_SECONDS="${OPENQAREER_WORKER_SETTLE_SECONDS:-15}"

# B901: 25.12 второй слот поднялся, когда обслуживание росло, и на сервере кончилась память. Слот
# занимает до 1 750 МБ; остальное — запас. На узле меньше 8 ГБ нужна треть его памяти. Ждать дольше
# трёх минут нельзя: CI даёт выкатке девять, а остановка обслуживания занимала до 213 с.
readonly MEMINFO_FILE="${OPENQAREER_MEMINFO_FILE:-/proc/meminfo}"
readonly MEMORY_CRITICAL_MB="${OPENQAREER_MEMORY_CRITICAL_MB:-600}"
readonly MEMORY_WAIT_SECONDS="${OPENQAREER_MEMORY_WAIT_SECONDS:-180}"

# Свободная память сервера с учётом кеша, который ядро отдаст. Не прочиталась — 0, а не «хватает».
available_mb() {
  local mb
  mb="$(awk '/^MemAvailable:/ { print int($2 / 1024) }' "$MEMINFO_FILE" 2>/dev/null || true)"
  printf '%s' "${mb:-0}"
}

slot_needs_mb() {
  local third
  third="$(awk '/^MemTotal:/ { print int($2 / 1024 / 3) }' "$MEMINFO_FILE" 2>/dev/null || true)"
  if ((${third:-0} > 0 && third < 2600)); then printf '%s' "$third"; else printf '2600'; fi
}

# Причина отказа start_slot: выкатка и откат кладут её в последнюю строку, её и показывает CI.
slot_failure=""

# Два чтения подряд: одно случайное слот не гасит.
critical_reads=0
memory_is_critical() {
  if (($(available_mb) < MEMORY_CRITICAL_MB)); then
    critical_reads=$((critical_reads + 1))
  else
    critical_reads=0
  fi
  ((critical_reads >= 2))
}

# Проверка памяти бережёт работающий сайт. Соседний слот не отвечает — беречь нечего, и новый
# поднимается сразу. Три пробы: одну сайт мог пропустить под нагрузкой. OPENQAREER_SKIP_MEMORY_CHECK=1
# обходит проверку вручную; выкатка из CI окружение не передаёт.
memory_guard_applies() {
  local -r live_port="$1"
  local _
  if [[ "${OPENQAREER_SKIP_MEMORY_CHECK:-}" == 1 ]]; then
    printf 'memory check skipped by OPENQAREER_SKIP_MEMORY_CHECK: %s MB available\n' "$(available_mb)"
    return 1
  fi
  for _ in 1 2 3; do
    [[ -n "$(slot_health "$live_port")" ]] && return 0
    sleep 1
  done
  printf 'memory check skipped: nothing answers on %s\n' "$live_port"
  return 1
}

wait_memory_for_slot() {
  local -r deadline=$((SECONDS + MEMORY_WAIT_SECONDS))
  local -r needs="$(slot_needs_mb)"
  local mb announced=0
  while mb="$(available_mb)" && ((mb < needs)); do
    if ((SECONDS >= deadline)); then
      slot_failure="not enough memory: $mb MB available, $needs MB needed, waited $MEMORY_WAIT_SECONDS s"
      return 1
    fi
    if ((announced == 0)); then
      printf 'waiting for memory before the second slot: %s MB available, %s MB needed\n' "$mb" "$needs"
      announced=1
    fi
    sleep 5
  done
}

slot_service() {
  printf 'openqareer-static@%s.service' "$1"
}

# Порт, на который сейчас смотрит Caddy. Сниппета нет только на хосте до
# установки B705: там трафик держит прежний openqareer-static.service на 3210.
active_port() {
  local port=""
  if [[ -f "$UPSTREAM_FILE" ]]; then
    # Первый адрес строки to — основной; второй, если есть, — резерв.
    port="$(sed -nE 's/^[[:space:]]*to[[:space:]]+127\.0\.0\.1:(3210|3211)([[:space:]]+127\.0\.0\.1:(3210|3211))?[[:space:]]*$/\1/p' \
      "$UPSTREAM_FILE" | head -n 1)"
    [[ -n "$port" ]] || fail "upstream snippet has no known port: $UPSTREAM_FILE"
  else
    port=3210
  fi
  printf '%s' "$port"
}

other_port() {
  if [[ "$1" == "3210" ]]; then printf '3211'; else printf '3210'; fi
}

slot_health() {
  curl -fsS --max-time 3 "http://127.0.0.1:$1/health" 2>/dev/null | tr -d '\r\n' || true
}

wait_slot_health() {
  local -r port="$1" expected="$2" guarded="$3"
  local -r deadline=$((SECONDS + HEALTH_WINDOW_SECONDS))
  while ((SECONDS < deadline)); do
    [[ "$(slot_health "$port")" == "$expected" ]] && return 0
    if [[ "$guarded" == 1 ]] && memory_is_critical; then
      slot_failure="memory ran out: $(available_mb) MB available while $port was starting"
      return 1
    fi
    sleep 1
  done
  slot_failure="no /health with the new release within $HEALTH_WINDOW_SECONDS s"
  return 1
}

slot_is_active() {
  systemctl is-active --quiet "$(slot_service "$1")"
}

legacy_is_active() {
  systemctl is-active --quiet "$LEGACY_SERVICE"
}

stop_slot() {
  sudo -n /usr/bin/systemctl stop "$(slot_service "$1")" || true
}

# Запускает релиз (путь относительно RELEASE_ROOT) на порту и ждёт его SHA.
# Трафик при этом остаётся на прежнем экземпляре; при неудаче новый гасится.
start_slot() {
  local -r port="$1" target="$2" expected="$3"
  local guarded=0
  # Прежний резерв на этом порту всё равно перезапустится: его память освобождается до счёта.
  if slot_is_active "$port"; then stop_slot "$port"; fi
  if memory_guard_applies "$(other_port "$port")"; then
    guarded=1
    wait_memory_for_slot || return 1
  fi
  mkdir -p "$RELEASE_ROOT/slots"
  local -r slot_next="$RELEASE_ROOT/slots/.$port.next.$$"
  rm -f -- "$slot_next"
  ln -s "../$target" "$slot_next"
  mv -Tf "$slot_next" "$RELEASE_ROOT/slots/$port"
  if ! sudo -n /usr/bin/systemctl restart "$(slot_service "$port")"; then
    slot_failure="systemd could not start it"
    stop_slot "$port"
    return 1
  fi
  if ! wait_slot_health "$port" "$expected" "$guarded"; then
    stop_slot "$port"
    return 1
  fi
}

# switch_upstream <основной> [резерв]
switch_upstream() {
  sudo -n "$UPSTREAM_HELPER" "$@"
}

# Нет файла — пустой отпечаток. Проверка до чтения: ошибка перенаправления `<`
# печатается раньше, чем действует `2>/dev/null` той же команды.
fingerprint_in() {
  [[ -f "$1/$2" ]] || return 0
  tr -d '\r\n' < "$1/$2"
}

unit_runs_from_link() {
  local exec_start
  exec_start="$(systemctl show -p ExecStart --value "$1" 2>/dev/null || true)"
  [[ "$exec_start" == *"$RELEASE_ROOT/$2/"* ]]
}

# B901: хеш содержимого файла окружения целиком (значение сменилось — перезапуск нужен). Значения и сам
# хеш никуда не печатаются. Печатает хеш; пустой вывод — файла нет (хост без него), код 1 — не прочитан.
env_hash() {
  local -r env_file="${OPENQAREER_ENV_FILE:-/etc/openqareer/openqareer.env}"
  [[ -e "$env_file" ]] || return 0
  sha256sum < "$env_file" 2>/dev/null | cut -d' ' -f1
  [[ "${PIPESTATUS[0]}" == 0 ]]
}

# 0 — окружение то же, что при последнем перезапуске службы; 1 — другое, не прочитано или нет записи.
env_unchanged() {
  local -r stamp="$RELEASE_ROOT/.$1.env-sha256"
  local current
  current="$(env_hash)" || return 1
  [[ -n "$current" ]] || return 0
  [[ -f "$stamp" && "$(tr -d '\r\n' < "$stamp")" == "$current" ]]
}

record_env_hash() {
  local current
  current="$(env_hash)" || return 0
  [[ -z "$current" ]] || printf '%s\n' "$current" > "$RELEASE_ROOT/.$1.env-sha256"
}

# refresh_worker <юнит> <ссылка> <файл отпечатка> <релиз> [watch-env|force]: печатает kept или restarted.
# watch-env: служба читает файл окружения (обслуживание); воркер соответствия его не отслеживает.
refresh_worker() {
  local -r service="$1" link_name="$2" fingerprint_file="$3" target="$4" watch_env="${5:-}"
  local next_fingerprint running_target running_fingerprint
  next_fingerprint="$(fingerprint_in "$RELEASE_ROOT/$target" "$fingerprint_file")"
  running_target="$(readlink "$link_name" 2>/dev/null || true)"
  running_fingerprint=""
  [[ -z "$running_target" ]] ||
    running_fingerprint="$(fingerprint_in "$RELEASE_ROOT/$running_target" "$fingerprint_file")"
  if [[ "$watch_env" != force && -n "$next_fingerprint" && "$next_fingerprint" == "$running_fingerprint" ]] &&
    unit_runs_from_link "$service" "$link_name" &&
    systemctl is-active --quiet "$service"; then
    if [[ "$watch_env" != watch-env ]] || env_unchanged "$link_name"; then
      printf 'kept'
      return 0
    fi
    printf 'environment of %s changed or unreadable, restarting\n' "$service" >&2
  fi
  local -r previous_target="$running_target"
  atomic_link "$target" "$link_name"
  # Вывод перезапуска — в stderr: stdout функции — только её итог.
  if ! sudo -n /usr/bin/systemctl restart "$service" >&2 ||
    ! systemctl is-active --quiet "$service"; then
    [[ -z "$previous_target" ]] || atomic_link "$previous_target" "$link_name"
    return 1
  fi
  [[ "$watch_env" != watch-env ]] || record_env_hash "$link_name"
  printf 'restarted'
}

# Перезапущенная служба держится: процесс тот же, systemd её не поднимал заново. Сразу после
# restart is-active говорит «да» и о процессе, который упадёт через секунду.
worker_holds() {
  local -r service="$1"
  local before after
  before="$(systemctl show -p MainPID --value "$service") $(systemctl show -p NRestarts --value "$service")"
  sleep "$WORKER_SETTLE_SECONDS"
  after="$(systemctl show -p MainPID --value "$service") $(systemctl show -p NRestarts --value "$service")"
  systemctl is-active --quiet "$service" && [[ "$before" == "$after" ]]
}

# return_worker <юнит> <ссылка> <файл отпечатка> <релиз> [force]: возвращает службу вслед за сайтом.
# Итог — в workers_done и workers_left: релиз, на который смотрит ссылка службы.
workers_done=""
workers_left=""
return_worker() {
  local -r service="$1" link_name="$2" target="$4"
  local state
  if state="$(refresh_worker "$service" "$link_name" "$3" "$target" "${5:-}")" &&
    { [[ "$state" == kept ]] ||
      { [[ "$(readlink "$link_name")" == "$target" ]] && worker_holds "$service"; }; }; then
    workers_done+=" $link_name=$state:$(fingerprint_in "$RELEASE_ROOT/$link_name" health)"
  else
    workers_left+=" $link_name:$(readlink "$link_name" 2>/dev/null || true)"
  fi
}

reserve_service() {
  printf 'openqareer-reserve@%s.service' "$1"
}

# Новый выкат или откат сам решает судьбу резерва: сторож прежнего окна
# останавливается до того, как скрипт что-либо меняет.
stop_reserve_watch() {
  local port
  for port in "${SLOT_PORTS[@]}"; do
    if systemctl is-active --quiet "$(reserve_service "$port")"; then
      sudo -n /usr/bin/systemctl stop "$(reserve_service "$port")" || true
    fi
  done
}

# Оставляет прежний экземпляр резервом: Caddy знает оба порта, сторож 10 минут
# смотрит за новым и гасит резерв сам, если новый не падал.
keep_reserve() {
  local -r new_port="$1" old_port="$2"
  sudo -n /usr/bin/systemctl enable "$(slot_service "$new_port")" ||
    printf 'warning: could not enable %s\n' "$(slot_service "$new_port")" >&2
  if legacy_is_active; then
    sudo -n /usr/bin/systemctl disable --now "$LEGACY_SERVICE" ||
      printf 'warning: could not stop %s\n' "$LEGACY_SERVICE" >&2
  fi
  sudo -n /usr/bin/systemctl restart "$(reserve_service "$new_port")"
}

# Гасит прежний экземпляр после переключения Caddy и закрепляет новый для
# загрузки хоста. Прежний сервис (до B705) выключается тем же шагом.
retire_slot() {
  local -r new_port="$1" old_port="$2"
  sudo -n /usr/bin/systemctl enable "$(slot_service "$new_port")" ||
    printf 'warning: could not enable %s\n' "$(slot_service "$new_port")" >&2
  sleep "$DRAIN_SECONDS"
  if slot_is_active "$old_port"; then
    stop_slot "$old_port"
  fi
  sudo -n /usr/bin/systemctl disable "$(slot_service "$old_port")" >/dev/null 2>&1 || true
  if legacy_is_active; then
    sudo -n /usr/bin/systemctl disable --now "$LEGACY_SERVICE" ||
      printf 'warning: could not stop %s\n' "$LEGACY_SERVICE" >&2
  fi
}
