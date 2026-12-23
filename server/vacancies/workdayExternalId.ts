import { firstOf, text, type JsonRecord } from './jsonVacancyRecord';

/** Буквы и четыре цифры подряд без пробелов (`JR1999599`, `Req.167349`): номер, даже если в адресе он другой. */
const LOOKS_LIKE_NUMBER = /^[a-z]{1,6}[._#-]?\d{4,}$/i;

const plain = (value: string): string => value.toLowerCase().replace(/[^0-9a-z]+/g, '');

const longestDigits = (value: string): string =>
  (value.match(/\d+/g) ?? []).reduce((best, run) => (run.length > best.length ? run : best), '');

/** Конец адреса после подчёркивания, приставка с годом остаётся: `Clerk_R26_6804-1` → `R26_6804-1`. */
function pathEnding(path: string): string | undefined {
  const tail = path.split('/').at(-1) ?? '';
  const ending = /_((?:[A-Z]+\d*_)?[^_]+)$/.exec(tail)?.[1];
  return ending && /\d{2}/.test(ending) ? ending : undefined;
}

/** Хвост `-1` Workday добавляет повторной публикации той же вакансии, в номер он не входит. */
function withoutRepeatMark(ending: string): string {
  const bare = ending.replace(/-\d{1,2}$/, '');
  return /\d/.test(bare) ? bare : ending;
}

function namesSamePosting(value: string, ending: string): boolean {
  const left = plain(value);
  const right = plain(withoutRepeatMark(ending));
  if (left === plain(ending) || (left.length >= 3 && plain(ending).includes(left))) return true;
  const digits = longestDigits(ending);
  return digits.length >= 4 && (left.includes(right) || longestDigits(value) === digits);
}

/**
 * Номер вакансии Workday. Работодатель сам решает, что стоит первым в `bulletFields`: обычно это
 * номер, но бывает город, магазин или вид договора. Тогда вакансии с одним и тем же «номером»
 * затирали друг друга, и номер берётся из адреса. Настоящий номер остаётся прежним.
 */
export function workdayExternalId(job: JsonRecord): string {
  const path = text(job.externalPath);
  const value = firstOf(job.bulletFields);
  if (!value) return path;
  const ending = pathEnding(path);
  if (!ending || LOOKS_LIKE_NUMBER.test(value.trim()) || namesSamePosting(value, ending))
    return value;
  return withoutRepeatMark(ending);
}

/** Сайт компании на Workday: без первого поля номером служит название, если в адресе нет номера. */
export function workdaySiteExternalId(job: JsonRecord): string {
  return workdayExternalId({ ...job, bulletFields: [firstOf(job.bulletFields) ?? job.title] });
}
