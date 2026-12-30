/** Правовые формы в названиях компаний: один список для справочника компаний и ключей отклика. */
export const LATIN_LEGAL_FORMS = [
  'inc', 'llc', 'ltd', 'limited', 'gmbh', 'ag', 'sa', 'sas', 'bv', 'corp', 'corporation', 'co', 'plc',
  'oy', 'ab', 'as', 'srl', 'spa', 'pty',
] as const;

export const RUSSIAN_LEGAL_FORMS = ['ооо', 'оао', 'зао', 'пао', 'ао'] as const;

/** «Co» и «Spa» бывают частью имени: «Coffee Co», «Smith & Co», «Relax Spa». Их разбирают отдельно. */
const PLAIN_FORMS = [
  ...LATIN_LEGAL_FORMS.filter((form) => form !== 'co' && form !== 'spa'),
  ...RUSSIAN_LEGAL_FORMS,
].join('|');
const WORD_START = '(?<![\\p{L}\\p{M}\\p{N}])';
const WORD_END = '(?![\\p{L}\\p{M}\\p{N}])';
const NOT_WORD = '[^\\p{L}\\p{M}\\p{N}]';

/** «S.A.», «L.L.C.», «S.p.A.». */
const DOTTED = new RegExp(`${WORD_START}(?:\\p{L}\\.){1,3}\\p{L}${WORD_END}\\.?`, 'gu');
const HEAD = new RegExp(`^${NOT_WORD}*(?:${RUSSIAN_LEGAL_FORMS.join('|')})${NOT_WORD}+(?=[\\p{L}\\p{N}])`, 'iu');
const TAIL = new RegExp(`${NOT_WORD}+(?:${PLAIN_FORMS})${NOT_WORD}*$`, 'iu');
/** Только итальянское написание: «Spa» и «SPA» пишут и салоны. */
const ITALIAN_TAIL = new RegExp(`${NOT_WORD}+SpA${NOT_WORD}*$`, 'u');
/** «Co» снимается лишь перед другой формой («Acme Co., Ltd.») и не после «&» или «and». */
const COMPANY_TAIL = new RegExp(`(?<!(?:[&+]|${WORD_START}(?:and|und|et|и))\\s*)[^\\p{L}\\p{M}\\p{N}&+]+co${NOT_WORD}*$`, 'iu');

/** Имя без правовой формы и сама форма. */
export interface LegalName {
  readonly bare: string;
  readonly form: string;
}

/** «S.p.A.» пишется по буквам, чтобы не совпасть с салоном «Relax Spa». */
const FORM_SPELLING: Readonly<Record<string, string>> = {
  limited: 'ltd',
  corporation: 'corp',
  spa: 's p a',
};

/** Все формы, которые может назвать `splitLegalForm`. */
export const NAMED_FORMS: readonly string[] = [
  ...new Set([...PLAIN_FORMS.split('|'), 'spa'].map((form) => FORM_SPELLING[form] ?? form)),
];

const letters = (value: string): string => (value.match(/[\p{L}\p{N}]/gu) ?? []).join('').toLowerCase();

/**
 * Форма в начале («ООО Ромашка») или в конце («Acme, Inc.»). Форма внутри имени или слова остаётся:
 * «SA Recycling», «AO Smith», «Souza Sá», «Nordic Ås». `null` — форма не названа.
 */
export function splitLegalForm(company: string): LegalName | null {
  const name = company
    .normalize('NFKC')
    .replace(DOTTED, (form) => form.replaceAll('.', ''))
    .trim();
  const headless = name.replace(HEAD, '');
  const tailless = headless.replace(ITALIAN_TAIL, '').replace(TAIL, '');
  const bare = tailless === headless ? headless : tailless.replace(COMPANY_TAIL, '');
  if (bare === name || letters(bare).length < 2) return null;
  const form = letters(HEAD.exec(name)?.[0] ?? (ITALIAN_TAIL.exec(headless) ?? TAIL.exec(headless))?.[0] ?? '');
  return { bare, form: FORM_SPELLING[form] ?? form };
}
