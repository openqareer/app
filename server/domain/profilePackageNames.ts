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

/** «Битрикс24», «Bitrix24» и «битриксе» сводятся к одному виду. */
function skeleton(word: string): string {
  return [...word.toLocaleLowerCase('ru')]
    .map((letter) => LATIN[letter] ?? letter)
    .join('')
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
