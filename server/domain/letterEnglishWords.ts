/**
 * B868: в русском письме нет обычных английских слов. Факты профиля часто на английском, и модель
 * переносила из них слова без перевода («вел tenders»). Названия и сокращения остаются: их пишут
 * с большой буквы, заглавными или с цифрой.
 */

/** Адреса почты, ссылки и имена сайтов: латиница в них не слова письма. */
const ADDRESS =
  /\S+@\S+|(?:https?:\/\/|www\.)\S+|[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.(?:com|ru|io|org|net|ai|dev|me|app)(?![\p{L}\p{N}])(?:\/\S*)?/giu;
/** Служебное слово внутри названия: «Bank of America», «Head of AI». */
const NAME_JOINER = /(?<=\p{Lu}[\p{L}\p{N}]*\s)(?:of|and|for|the|de|von)(?=\s+\p{Lu})/gu;
const LATIN_TOKEN = /\p{Script=Latin}[\p{Script=Latin}\p{N}]*/gu;
const ALL_LOWERCASE = /^\p{Ll}{2,}$/u;
/** Продукты, чьё имя и по-русски пишут строчными. */
const LOWERCASE_NAMES = new Set(
  'nginx npm git kubectl etcd systemd cron bash grep curl ssh sudo pandas numpy'.split(' '),
);

/**
 * Есть ли в русской фразе обычное английское слово; `names` — названия, взятые из источников.
 * Слова самой вакансии письмо пишет так же, как она («e-commerce», «frontend»).
 */
export function hasEnglishWord(
  sentence: string,
  names: readonly string[],
  vacancy: readonly string[],
): boolean {
  const quoted = new Set(vacancy.join(' ').toLowerCase().match(LATIN_TOKEN) ?? []);
  const text = names
    .reduce((rest, name) => (name ? rest.split(name).join(' ') : rest), sentence)
    .replace(ADDRESS, ' ')
    .replace(NAME_JOINER, ' ');
  return (text.match(LATIN_TOKEN) ?? []).some(
    (word) => ALL_LOWERCASE.test(word) && !LOWERCASE_NAMES.has(word) && !quoted.has(word),
  );
}
