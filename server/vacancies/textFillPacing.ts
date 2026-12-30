/** Сроки, паузы и пределы дочитки текстов. */

export const DEFAULT_PER_SOURCE = 2;
export const DEFAULT_MAX_ATTEMPTS = 3;
export const DEFAULT_DELAY_MS = 1_500;
/** B891: тексты списка пишутся порциями с паузой: 50 одной транзакцией дают стоянку. */
export const BULK_WRITE_CHUNK = 10;
export const BULK_WRITE_PAUSE_MS = 250;
/** B891: предел разбора одного списка; что не успело, спрашивается снова без попытки. */
export const BULK_PARSE_MS = 5_000;

export const DEFAULT_THROTTLE_PAUSE_MS = 15 * 60_000;
/**
 * B761 25.11, прод: 12,7 из 13,7 тыс. площадок без единой записи на дочитку стоили 87 с
 * чтения пула за проход, а проход шёл каждые 20 с. Пустая площадка ждёт час или нового
 * принятого чтения (`wake`).
 */
export const IDLE_PAUSE_MS = 60 * 60_000;
/** Разброс паузы: без него пустые площадки снова смотрелись бы все разом раз в час. */
export const IDLE_PAUSE_JITTER = 0.2;
/**
 * Время обхода площадок без известной работы за такт (10 с). Предел в 200 площадок на холодной
 * базе занимал 38 с первой минуты (прод 25.11, 07:30Z): обход большой площадки — десятки мс.
 */
export const PROBE_BUDGET_MS = 2_000;
export const NO_TEXT_PAUSE_MS = 6 * 60 * 60_000;
/**
 * Столько человек ждёт текст открытой карточки. Запрошенные раньше, как и вся подборка, идут первыми
 * в серии: на общем хосте Paylocity и Paycom такая доска есть всегда, и за место приходил один текст.
 */
export const JUST_OPENED_MS = 60_000;
/** Стоянка цикла от этого порога обрывает запросы по таймауту: массовый такт пропускается. */
export const LOOP_STALL_SKIP_MS = 3_000;

/** Пауза пустой площадки с разбросом: `random` — число от 0 до 1. */
export function idlePauseMs(random: number): number {
  return Math.round(IDLE_PAUSE_MS * (1 + IDLE_PAUSE_JITTER * (2 * random - 1)));
}
