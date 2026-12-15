#!/usr/bin/env python3
"""Выходной коннектор openqareer → hh.ru (B214).

Нода eterapy-2 — единственный наш адрес, с которого hh.ru вообще отвечает:
со всех прочих приходит 451. Коннектор намеренно узкий: он читает один адрес
hh.ru и отдаёт тело. Он ничего не пишет, никуда не ходит кроме hh.ru и не
принимает соединений — вызывается только через SSH с принудительной командой,
поэтому открытых портов на ноде не появляется.

Протокол: адрес приходит одной строкой в stdin, тело уходит в stdout.
Первая строка ответа — код HTTP и длина, дальше пустая строка и тело.
"""
import os
import sys
import tempfile
import time
import urllib.error
import urllib.request
from urllib.parse import urlparse

# Только эти узлы. Адрес с любым другим узлом — отказ, а не запрос: коннектор
# стоит внутри чужого контура, и превращать его в открытый пересыльщик нельзя.
ALLOWED_HOSTS = frozenset({'hh.ru', 'api.hh.ru'})
MAX_BYTES = 8 * 1024 * 1024
TIMEOUT_SECONDS = 30
# Вторая линия вежливости: расписание живёт в продукте, но коннектор не должен
# зависеть от того, что вызывающий его соблюдает.
MIN_INTERVAL_SECONDS = 1.0
STAMP_PATH = os.path.join(tempfile.gettempdir(), 'hh-egress.stamp')

USER_AGENT = (
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
    '(KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'
)


class AllowedRedirect(urllib.request.HTTPRedirectHandler):
    """Каждый переход проверяется заново: редирект не выводит коннектор за список узлов."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):  # noqa: ANN001
        target = urlparse(newurl)
        if target.scheme != 'https' or target.hostname not in ALLOWED_HOSTS:
            raise urllib.error.HTTPError(newurl, code, 'redirect-not-allowed', headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def refuse(reason: str) -> None:
    sys.stdout.write(f'000 0 {reason}\n\n')
    sys.exit(1)


def throttle() -> None:
    """Пауза между запросами, даже если вызывающий её не выдержал."""
    try:
        previous = os.path.getmtime(STAMP_PATH)
        waited = time.time() - previous
        if waited < MIN_INTERVAL_SECONDS:
            time.sleep(MIN_INTERVAL_SECONDS - waited)
    except OSError:
        pass
    try:
        with open(STAMP_PATH, 'w') as stamp:
            stamp.write('.')
    except OSError:
        pass


def main() -> None:
    raw = sys.stdin.readline().strip()
    if not raw:
        refuse('empty-url')
    if len(raw) > 2000:
        refuse('url-too-long')

    parsed = urlparse(raw)
    if parsed.scheme != 'https':
        refuse('scheme-not-https')
    if parsed.hostname not in ALLOWED_HOSTS:
        refuse('host-not-allowed')

    throttle()

    request = urllib.request.Request(
        raw,
        headers={
            'User-Agent': USER_AGENT,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ru-RU,ru;q=0.9,en;q=0.8',
        },
    )
    try:
        with urllib.request.build_opener(AllowedRedirect).open(request, timeout=TIMEOUT_SECONDS) as response:
            body = response.read(MAX_BYTES)
            status = response.status
    except urllib.error.HTTPError as error:
        # Отказ площадки — это ответ, а не поломка: продукт должен прочитать
        # 403 или 451 как измерение, иначе причина снова потеряется.
        body = error.read(MAX_BYTES)
        status = error.code
    except Exception as error:  # noqa: BLE001 — причину обязан увидеть вызывающий
        refuse(f'fetch-failed:{type(error).__name__}')
        return

    sys.stdout.write(f'{status} {len(body)}\n\n')
    sys.stdout.flush()
    sys.stdout.buffer.write(body)


if __name__ == '__main__':
    main()
