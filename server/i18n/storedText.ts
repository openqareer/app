import { SOURCE_LANGUAGE } from '../../shared/i18n/language';
import { inLanguage, requestLanguage } from './requestLanguage';

type Values = Readonly<Record<string, string>>;

/** Фраза, которую сервер записал в базу по-русски: имена подстановок и сам текст через `t()`. */
export interface StoredPhrase {
  readonly names?: readonly string[];
  readonly say: (values: Values) => string;
}

interface Matcher {
  readonly pattern: RegExp;
  readonly names: readonly string[];
  readonly say: StoredPhrase['say'];
}

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Русский текст фразы с метками вместо значений → выражение, которое достаёт значения обратно. */
function matcherOf({ names = [], say }: StoredPhrase): Matcher {
  const marks = Object.fromEntries(names.map((name, index) => [name, `⟦${index}⟧`]));
  const source = escaped(inLanguage(SOURCE_LANGUAGE, () => say(marks)));
  const order: string[] = [];
  const body = source.replace(/⟦(\d+)⟧/gu, (_mark, index: string) => {
    order.push(names[Number(index)]!);
    return '(.+?)';
  });
  return { pattern: new RegExp(`^${body}$`, 'su'), names: order, say };
}

/**
 * B845: в базе лежит русский текст (журнал профиля, находки следа), а читает его человек на своём
 * языке. Узнанная фраза говорится заново через словарь; незнакомая и слова человека — как есть.
 */
export function storedTextReader(phrases: readonly StoredPhrase[]): (text: string) => string {
  let matchers: readonly Matcher[] | null = null;
  return function read(text: string): string {
    if (requestLanguage() === SOURCE_LANGUAGE) return text;
    matchers ??= phrases.map(matcherOf);
    for (const { pattern, names, say } of matchers) {
      const found = pattern.exec(text);
      if (!found) continue;
      return say(Object.fromEntries(names.map((name, index) => [name, read(found[index + 1]!)])));
    }
    return text;
  };
}
