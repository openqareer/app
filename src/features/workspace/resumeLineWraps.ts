/**
 * Строка, которую PDF перенёс у края страницы, — не конец фразы. Перенос узнаём по ширине:
 * следующее слово уже не поместилось бы. Короткие строки («Java, SQL» под «React, CSS») целы.
 */
const MIN_WRAPPED_LENGTH = 60;
/** Шрифт пропорциональный: длина в знаках у полных строк гуляет. */
const FULL_LINE_SHARE = 0.92;
const LIST_COMMAS = 2;

function joinWraps(text: string, continues: (line: string, next: string) => boolean): string {
  const lines = text.split('\n').map((line) => line.trim());
  const full = Math.max(...lines.map((line) => line.length)) * FULL_LINE_SHARE;
  return lines.reduce((joined, next, index) => {
    if (index === 0) return next;
    const line = lines[index - 1]!;
    const withNextWord = line.length + 1 + (next.split(' ')[0]?.length ?? 0);
    const wrapped = line.length >= MIN_WRAPPED_LENGTH && withNextWord >= full;
    return `${joined}${wrapped && continues(line, next) ? ' ' : '\n'}${next}`;
  }, '');
}

/** Список через запятую: навык, разрезанный концом строки, — один навык («SAP» + «MM»). */
export function joinWrappedList(text: string): string {
  return joinWraps(
    text,
    (line, next) =>
      line.split(',').length > LIST_COMMAS &&
      !/[,;.]$/u.test(line) &&
      next.length > 0 &&
      !/^[^,]{2,40}:\s/u.test(next),
  );
}

/** Абзац: предложение продолжается со строчной буквы. */
export function joinWrappedSentences(text: string): string {
  return joinWraps(text, (line, next) => !/[.!?:;…]$/u.test(line) && /^\p{Ll}/u.test(next));
}
