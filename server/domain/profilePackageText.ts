import type { PackageLine } from './profilePackage';
import { quantityFacts } from './quantityFacts';

/** Разбор текстов для проверки пакета правок. */
export type Gender = 'f' | 'm';

/** Род глагола в начале предложения или после «я»: только там он точно о самом кандидате. */
export function genders(texts: readonly string[]): Gender[] {
  return texts.flatMap((text) =>
    [...text.matchAll(/(?:^|[.!?]\s+|(?:^|[^\p{L}])я\s+)(\p{L}{4,})/giu)].flatMap(([, word]) => {
      if (/(?:[аияеу]ла|лась)$/iu.test(word!)) return ['f' as const];
      return /(?:[аияеу]л|лся)$/iu.test(word!) ? ['m' as const] : [];
    }),
  );
}

export const clean = (text: string): string =>
  text
    .replace(/[ \t\u00a0]+/gu, ' ')
    .replace(/^[-–—•*]\s*/u, '')
    .trim();
export const sentence = (text: string): string => {
  const flat = clean(text.replace(/\s+/gu, ' '));
  return flat && !/[.!?…]$/u.test(flat) ? `${flat}.` : flat;
};

export const nameKey = (name: string): string =>
  name
    .toLocaleLowerCase('ru')
    .replace(/ё/gu, 'е')
    .replace(/\([^)]*\)/gu, ' ')
    .replace(/[^\p{L}\p{N}+#]+/gu, '');

export const lostNumbers = (text: string, kept: ReturnType<typeof quantityFacts>): number[] => [
  ...new Set(
    quantityFacts(text)
      .map(({ value }) => value)
      .filter((value) => value > 3 && !kept.some((fact) => fact.value === value)),
  ),
];

/** «44-ФЗ», «ISO 9001»: номер закона или стандарта — не масштаб сделанного. */
const STANDARD =
  /\d+-(?:ФЗ|FZ)|(?:ФЗ|ISO|ИСО|ГОСТ|СанПиН|СНиП)(?![\p{L}])[\s№\p{Lu}]*\d[\d.:/-]*/gu;

const scaleOf = (text: string): number[] =>
  lostNumbers(text.replace(STANDARD, ' '), []).filter((value) => value < 1900 || value > 2100);

/** Числа прежних строк, если в итоге вместо них не осталось ни одного: он теряет масштаб. */
export function missingScale(
  text: string,
  replaced: readonly { readonly text: string }[],
): number[] {
  if (replaced.length < 2 || scaleOf(text).length > 0) return [];
  return scaleOf(replaced.map((line) => line.text).join('\n'));
}

/** Кандидат сам назвал себя основателем этого дела; «отчитывалась основателю» — не о нём. */
export function founderTitle(said: string, language: 'ru' | 'en'): string | undefined {
  const own =
    /(?:^|[^\p{L}])я\s+(?:\p{L}{2,4}\s+|[—–-]\s+)?(со)?основа(?:тель|л)|(?:^|[^\p{L}])I(?:\s+am|['’]m)?\s+(?:the\s+|a\s+)?(co-?)?found(?:er|ed)(?!\p{L})/iu.exec(
      said,
    );
  if (!own) return undefined;
  const shared = Boolean(own[1] ?? own[2]);
  if (language === 'en') return shared ? 'Co-Founder' : 'Founder';
  return shared ? 'Сооснователь' : 'Основатель';
}

export function httpsUrl(
  value: string | null | undefined,
  sources: readonly string[],
): string | undefined {
  const host = (value ?? '')
    .trim()
    .replace(/^https?:\/\//iu, '')
    .replace(/\/+$/u, '');
  if (!host || !/^[\p{L}\d-]+(?:\.[\p{L}\d-]+)+(?:\/\S*)?$/u.test(host)) return undefined;
  if (!sources.some((source) => source.toLowerCase().includes(host.toLowerCase())))
    return undefined;
  return `https://${host}`;
}

export function sameProject(
  project: { readonly name: string; readonly url: string },
  name: string,
  url: string | undefined,
): boolean {
  const [known, key] = [nameKey(project.name), nameKey(name)];
  if (url && project.url.toLowerCase().includes(url.slice('https://'.length).toLowerCase()))
    return true;
  return key.length >= 4 && (known.startsWith(key) || key.startsWith(known));
}

/** Модель называет одно новое место дважды под разными ключами. Другое начало работы — другое место. */
export const sameNewPlace = (
  lines: readonly PackageLine[],
  title: string,
  employer: string,
  start = '',
): string | undefined =>
  lines.find(
    ({ kind, fields }) =>
      kind === 'place' &&
      nameKey(fields?.employer ?? '') === nameKey(employer) &&
      nameKey(fields?.title ?? '') === nameKey(title) &&
      (!start || !fields?.startDate || fields.startDate === start),
  )?.id;
