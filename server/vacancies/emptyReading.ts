/**
 * B886: чтение без единой записи при открытых вакансиях здоровьем не считается. На проде «Работа
 * России» отдавала ноль, оставаясь `healthy`, а 16 597 из 16 644 вакансий не видели неделю.
 * Вакансии не снимаются и опрос не останавливается.
 */
export const EMPTY_READING = 'empty_reading';
/** После стольких подряд источник считается неисправным. */
export const FAULTY_AFTER_EMPTY_READINGS = 3;

/** `read` — сколько записей показала площадка; `open` — открытые у нас после чтения. */
export function emptyReading(input: {
  readonly read: number;
  readonly refused: boolean;
  readonly open: number;
}): boolean {
  return input.open > 0 && (input.read === 0 || input.refused);
}

/** Отметка проверенных страниц пустой доски (`emptyBoard.ts`): стоит в конце сообщения. */
export const PAGES_GONE = / pages_gone=(\S+)$/;

const STREAK = new RegExp(`^${EMPTY_READING} n=(\\d+) open=\\d+(?: since=(\\S+))?`);

/** B985: с какого времени подряд идут полные пустые чтения; `NaN` — их не было. */
export const emptySinceMs = (message: string | undefined): number =>
  Date.parse(STREAK.exec(message ?? '')?.[2] ?? '');

/** Сообщение состояния; счёт подряд живёт в нём и переживает перезапуск. */
export function noteEmptyReading(
  sourceId: string,
  previousMessage: string | undefined,
  open: number,
  fullAtMs?: number,
): string {
  const previous = STREAK.exec(previousMessage ?? '');
  const inARow = Number(previous?.[1] ?? 0) + 1;
  const since =
    fullAtMs === undefined ? '' : ` since=${previous?.[2] ?? new Date(fullAtMs).toISOString()}`;
  // Чтение, где снятие придержано, ответ проверки не стирает: иначе страницы спросят заново.
  const mark = fullAtMs === undefined ? '' : (PAGES_GONE.exec(previousMessage ?? '')?.[0] ?? '');
  const faulty = inARow >= FAULTY_AFTER_EMPTY_READINGS;
  console.warn(
    JSON.stringify({
      event: faulty ? 'source_reading_faulty' : 'source_reading_empty',
      sourceId,
      open,
      inARow,
    }),
  );
  return `${EMPTY_READING} n=${inARow} open=${open}${since}${mark}`;
}

/** Числа среза перечитываются после сбоя; пустое чтение записывает их само. */
export const countsMayBeStale = (state: {
  readonly lastStatus?: string;
  readonly lastErrorMessage?: string;
}): boolean =>
  state.lastStatus !== 'healthy' && !state.lastErrorMessage?.startsWith(`${EMPTY_READING} `);
