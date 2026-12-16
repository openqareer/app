/**
 * B877: требование вакансии и пункт резюме стоят в разных падежах («Закупки» — «группы закупок»,
 * «Работа с поставщиками» — «40 поставщиков»). Навыки вне словаря сверяются по основам русских слов:
 * окончания и беглая гласная («закупк(а)» — «закупок») меняются, основа — нет. Латиница и смешанные
 * названия так не сверяются: там остаётся дословное совпадение.
 */
const ENDING =
  '(?:ами|ями|ыми|ими|ого|его|ому|ему|ием|ой|ей|ом|ем|ам|ям|ах|ях|ов|ев|ия|ию|ии|ий|ый|ая|яя|ое|ее|ые|ие|ую|юю|ым|им|ых|их|а|я|о|е|у|ю|ы|и|ь|й)';
const TRAILING = new RegExp(`${ENDING}$`, 'u');
const MIN_STEM = 4;
/** Слова, которые есть в названии требования, но не называют сам навык. */
const EMPTY_WORDS = new Set(['работа', 'опыт', 'навык', 'навыки', 'знание', 'владение', 'умение']);
const CYRILLIC_PHRASE = /^[\p{Script=Cyrillic}\s-]+$/u;

const flat = (text: string): string => text.toLocaleLowerCase('ru-RU').replace(/ё/gu, 'е');

function wordPattern(word: string): RegExp {
  let stem = word.replace(TRAILING, '');
  if (stem.length < MIN_STEM) stem = word;
  if (stem.endsWith('к') && stem.length > MIN_STEM) stem = stem.slice(0, -1);
  return new RegExp(`(?<![\\p{L}])${stem}(?:к|ок|ек)?${ENDING}?(?![\\p{L}])`, 'u');
}

/** Проверка «все значимые слова требования есть в одной строке»; `null` — по основам не сверяем. */
export function russianStemMatcher(requirement: string): ((text: string) => boolean) | null {
  const phrase = flat(requirement).trim();
  if (!CYRILLIC_PHRASE.test(phrase)) return null;
  const words = phrase
    .split(/[\s-]+/u)
    .filter((word) => word.length >= MIN_STEM && !EMPTY_WORDS.has(word));
  if (words.length === 0) return null;
  const patterns = words.map(wordPattern);
  return (text) => {
    const source = flat(text);
    return patterns.every((pattern) => pattern.test(source));
  };
}
