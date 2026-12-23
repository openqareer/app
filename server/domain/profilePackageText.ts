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
