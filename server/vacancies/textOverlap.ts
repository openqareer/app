/**
 * B910: одна ли работа описана в двух текстах. Мера — доля троек соседних слов короткого текста,
 * которые есть в длинном: выдержка и полное описание одной вакансии совпадают почти целиком, а общие
 * слова должности («опыт», «projects») разные работы не сближают.
 *
 * Замер 27.12 на 50 парах Al Shirawi, прочитанных вручную: у одной работы не ниже 0,86, у разных не
 * выше 0,25.
 */

/** Короче сравнивать нечего: «полный день, офис» есть у всех. */
const MIN_WORDS = 20;

/** Латинские двойники русских букв: hh.ru отдаёт «Xочешь присоeдиниться». */
const LOOKALIKES: Readonly<Record<string, string>> = {
  a: 'а',
  b: 'в',
  c: 'с',
  e: 'е',
  h: 'н',
  k: 'к',
  m: 'м',
  o: 'о',
  p: 'р',
  t: 'т',
  x: 'х',
  y: 'у',
};

const withOneAlphabet = (word: string): string =>
  /[а-я]/u.test(word) && /[a-z]/u.test(word)
    ? word.replace(/[a-z]/gu, (letter) => LOOKALIKES[letter] ?? letter)
    : word;

const wordsOf = (text: string): string[] =>
  text
    .replace(/<[^>]+>|&[a-z#\d]+;/giu, ' ')
    .toLowerCase()
    .replace(/ё/gu, 'е')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(withOneAlphabet);

export type TextTriples = ReadonlySet<string> | undefined;

/** Разобранный текст: с одной главной сравнивают десятки карточек, разбирать её заново дорого. */
export function textTriples(text: string): TextTriples {
  const words = wordsOf(text);
  if (words.length < MIN_WORDS) return undefined;
  return new Set(
    words.slice(2).map((word, index) => `${words[index]} ${words[index + 1]} ${word}`),
  );
}

/** От 0 до 1; `undefined`, когда хотя бы у одной стороны текста нет. */
export function triplesOverlap(a: TextTriples, b: TextTriples): number | undefined {
  if (!a || !b) return undefined;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let shared = 0;
  for (const triple of small) if (large.has(triple)) shared += 1;
  return shared / small.size;
}
