/**
 * B897: адрес вакансии, когда английский слаг роли не собирается (`buildVacancySlug` вернул null).
 *
 * Правило владельца остаётся: транслита и кириллицы в адресе нет. Уровни, первый подходящий:
 * 2. латинские слова самого названия — диакритика снята, без перевода («Développeur» → developpeur),
 *    либо самый длинный латинский отрезок смешанного названия («行政楼层主管 Executive Floor Supervisor»);
 * 3. нейтральный `vacancy-in-<место>` или `remote-vacancy`, без места — `vacancy`.
 * Язык и тему поиску сообщают заголовок, H1 и текст страницы, а не слаг.
 */
const MAX_TOKENS = 8;
const MAX_SLUG_LENGTH = 70;
const MIN_RUN_TOKENS = 2;
const MIN_TOKEN_LENGTH = 3;
const LATIN_TOKEN = /^[a-z0-9]+$/u;
const STOP_WORDS = new Set([
  'de',
  'la',
  'le',
  'el',
  'en',
  'und',
  'the',
  'of',
  'for',
  'and',
  'des',
  'du',
]);
const FOLDED: Readonly<Record<string, string>> = {
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  ø: 'o',
  ł: 'l',
  đ: 'd',
  ı: 'i',
  ð: 'd',
  þ: 'th',
};
const NON_LATIN_LETTER = /(?!\p{Script=Latin})\p{L}/u;

/** Строчная латиница без диакритики; прочие письменности остаются как есть. */
function foldLatin(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ßæœøłđıðþ]/gu, (char) => FOLDED[char] ?? char)
    .normalize('NFD')
    .replace(/\p{M}+/gu, '');
}

function wordsOf(text: string): string[] {
  return text.split(/[^\p{L}\p{N}]+/u).filter((token) => token.length > 0);
}

function joinTokens(tokens: readonly string[]): string | null {
  const kept = tokens.filter((token) => !STOP_WORDS.has(token)).slice(0, MAX_TOKENS);
  let slug = '';
  for (const token of kept) {
    const next = slug ? `${slug}-${token}` : token;
    if (next.length > MAX_SLUG_LENGTH) break;
    slug = next;
  }
  return slug || null;
}

/** Название целиком латиницей (возможно, с диакритикой): слова как есть, без перевода. */
function latinScriptSlug(title: string): string | null {
  if (NON_LATIN_LETTER.test(title)) return null;
  const tokens = wordsOf(foldLatin(title));
  if (tokens.length === 0 || !tokens.every((token) => LATIN_TOKEN.test(token))) return null;
  return joinTokens(tokens);
}

/** Самый длинный отрезок ASCII-слов в названии с чужой письменностью. */
function mixedScriptSlug(title: string): string | null {
  const runs = title.match(/[A-Za-z0-9][A-Za-z0-9\s\-/&.,'’()]*/gu) ?? [];
  let best: string[] = [];
  for (const run of runs) {
    const tokens = wordsOf(run.toLowerCase()).filter(
      (token) => token.length >= MIN_TOKEN_LENGTH && /\p{L}/u.test(token),
    );
    if (tokens.length > best.length) best = tokens;
  }
  return best.length >= MIN_RUN_TOKENS ? joinTokens(best) : null;
}

/** Слаг уровня 2 или `null`. */
export function latinWordsSlug(title: string): string | null {
  return latinScriptSlug(title) ?? mixedScriptSlug(title);
}

/** Слаг уровня 3: нейтральное имя по месту. `place` — английский слаг города или `remote`. */
export function neutralVacancySlug(place?: string): string {
  if (!place) return 'vacancy';
  return place === 'remote' ? 'remote-vacancy' : `vacancy-in-${place}`;
}
