/**
 * Названия в тексте правки, которых нет в источнике: выдуманный продукт или компания. Проверяются
 * слова особой формы (TypeScript, n8n, 1C, SAP) и русские слова с заглавной внутри предложения.
 */
const COMMON = new Set(
  `ai ии ит it sla kpi api crm erp b2b b2c b2g saas paas iaas ci cd cicd qa hr pr llm seo geo ux ui pl p&l gdpr itil ats mvp r&d
  cto ceo cfo coo cpo vp nps csat roi ltv cac arr mrr okr sql pdf id url gmv pos ooo ооо ип усн ндс мвп тз кп смк dau mau p2p e2e
  macos ios devops mlops smm usa us uk eu uae ecommerce к/п рф снг ceo's kpis slas apis llms`.split(
    /\s+/u,
  ),
);
const LATIN: Readonly<Record<string, string>> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
};

export const transliterated = (text: string): string =>
  [...text].map((letter) => LATIN[letter] ?? letter).join('');

/** «Битрикс24», «Bitrix24» и «битриксе» сводятся к одному виду. */
function skeleton(word: string): string {
  return transliterated(word.toLocaleLowerCase('ru'))
    .replace(/[^a-z0-9]/gu, '')
    .replace(/x/gu, 'ks')
    .replace(/c(?!h)/gu, 'k')
    .replace(/[yj]/gu, 'i')
    .replace(/(.)\1+/gu, '$1');
}

const wordsOf = (text: string): string[] => text.match(/[\p{L}\d][\p{L}\d&/+#-]*/gu) ?? [];

/** Слово особой формы: заглавная внутри, буквы с цифрой или аббревиатура. */
const isShaped = (word: string): boolean =>
  /\p{Ll}\p{Lu}/u.test(word) ||
  (/\p{L}/u.test(word) &&
    /^(?=.*\d)[\p{L}\d]+$/u.test(word) &&
    !/^\d+(?:-?\p{Ll}+|[KMB])$/u.test(word)) ||
  /^[\p{Lu}&/]{2,}\d*$/u.test(word);

function russianNames(text: string): string[] {
  return [
    ...text.matchAll(/(?<=[\p{L}\d,»)]\s+[«"]?)\p{Script=Cyrillic}[\p{Script=Cyrillic}-]{3,}/gu),
  ]
    .map(([word]) => word)
    .filter((word) => /^\p{Lu}\p{Ll}/u.test(word));
}

const STEM = 5;

/** Собственные названия: слова особой формы, «152-ФЗ» и слова с заглавной не в начале фразы. */
export function nameTokens(text: string): string[] {
  const shaped = wordsOf(text).filter(
    (word) => isShaped(word) || /^\d+-\p{Lu}{2,}$/u.test(word) || /^\p{Lu}{2,}-\p{L}+$/u.test(word),
  );
  const capital = [
    ...text.matchAll(/(?<=[\p{L}\d,;»)]\s+[«"(]?)\p{Lu}\p{Ll}[\p{L}\d&+#.-]*/gu),
  ].map(([word]) => word.replace(/[.-]+$/u, ''));
  return [...new Set([...shaped, ...capital])];
}

/** «Россетях» и «Россети», «152-ФЗ» и «152-FZ»: короткие названия сравниваются целиком. */
export function sameName(left: string, right: string): boolean {
  const [a, b] = [skeleton(left), skeleton(right)];
  if (!a || !b) return false;
  if (a === b) return true;
  const stem = Math.max(STEM, Math.min(a.length, b.length) - 2);
  return Math.min(a.length, b.length) >= STEM && a.slice(0, stem) === b.slice(0, stem);
}

export function unsourcedNames(text: string, sources: readonly string[]): string[] {
  const known = [
    ...new Set(sources.flatMap(wordsOf).flatMap((word) => [word, ...word.split(/[/-]/u)])),
  ]
    .map(skeleton)
    .filter(Boolean);
  const glued = skeleton(sources.join(''));
  const found = (word: string): boolean => {
    const key = skeleton(word);
    if (!key) return true;
    if (known.includes(key)) return true;
    if (key.length < 4) return false;
    const stem = key.slice(0, Math.max(4, Math.min(STEM, key.length - 1)));
    return known.some((item) => item.startsWith(stem)) || glued.includes(key);
  };
  const shaped = wordsOf(text)
    .flatMap((word) => word.split('/'))
    .filter((word) => isShaped(word) && !COMMON.has(word.toLocaleLowerCase('ru')));
  return [...new Set([...shaped, ...russianNames(text)])].filter((word) => !found(word));
}
