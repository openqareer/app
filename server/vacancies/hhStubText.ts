/**
 * B794: before #1202 a card text stopped at its first nested block («Обязанности:» and nothing else),
 * and a stored text is never asked again. A text this short is asked once more: a card
 * that really is short costs one request and is marked `descriptionShort`, a cut one gets its requirements.
 */
export const HH_STUB_TEXT_CHARS = 300;

/**
 * A short or cut stored text nobody has read from the page since: one read per vacancy,
 * the answer is kept in the pool and marked `descriptionShort`.
 */
export function hhTextNeedsRead(vacancy: {
  readonly fullDescription?: string;
  readonly descriptionShort?: boolean;
}): boolean {
  if (!vacancy.fullDescription?.trim()) return true;
  return !vacancy.descriptionShort && isHhUnfinishedText(vacancy.fullDescription);
}

export function isHhUnfinishedText(text: string | undefined): boolean {
  return isHhStubText(text) || isHhCutText(text);
}

/** Заголовки разделов, которые на hh пишут и без двоеточия. */
const CUT_HEADINGS = [
  'Требования',
  'Обязанности',
  'Условия',
  'Задачи',
  'Мы предлагаем',
  'Что мы предлагаем',
  'Что нужно делать',
  'Чем предстоит заниматься',
  'Ваши задачи',
  'Мы ожидаем',
  'Что мы ожидаем',
] as const;

/** Пустые пункты и пробелы в конце текста: `rtrim` в базе снимает те же знаки. */
const TRAILING_MARKS = ' -\t\r\n';
/** Ссылка gsz.gov.by, которую hh не переносит: такой текст кончается двоеточием, но цел. */
const DROPPED_LINK = /gsz\.gov\.\S{0,2}by:$/;

/**
 * B872: разбор до 25.11 обрывал карточку на первом вложенном блоке, а на hh это заголовок
 * раздела. Обрыв узнаётся по концу текста; свежее чтение, кончающееся так же, — пустой раздел
 * на самой странице, его отмечает `descriptionShort`.
 */
export function isHhCutText(text: string | undefined): boolean {
  const value = text ?? '';
  let end = value.length;
  while (end > 0 && TRAILING_MARKS.includes(value[end - 1]!)) end -= 1;
  const tail = value.slice(0, end);
  if (tail.endsWith(':')) return !DROPPED_LINK.test(tail);
  const lastLine = tail.slice(tail.lastIndexOf('\n') + 1);
  return (CUT_HEADINGS as readonly string[]).includes(lastLine);
}

/** То же правило условием SQL для колонки с текстом. */
export function hhCutTextSql(column: string): string {
  const tail = `(char(10) || rtrim(${column}, ' -' || char(9, 10, 13)))`;
  const headings = CUT_HEADINGS.map((heading) => `${tail} LIKE '%' || char(10) || '${heading}'`);
  return `((${tail} LIKE '%:' AND ${tail} NOT LIKE '%gsz.gov%by:') OR ${headings.join(' OR ')})`;
}

export function isHhStubText(text: string | undefined): boolean {
  const length = text?.trim().length ?? 0;
  return length < HH_STUB_TEXT_CHARS;
}
