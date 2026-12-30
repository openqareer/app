import { createHash } from 'node:crypto';
import { knownAtsAddress } from '../../shared/atsForm';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { wasSent } from '../../shared/applicationSent';
import { linkedinJobId } from '../../shared/linkedinJobId';
import { NAMED_FORMS, RUSSIAN_LEGAL_FORMS, splitLegalForm } from './legalForms';
import { rowIds } from './sentApplication';

/** Вакансия так, как её видит отклик: у каждой карточки и площадки свои номер и адрес. */
export interface VacancyFacts {
  readonly clusterId?: string | null;
  /** Другие записи той же карточки: одна должность в нескольких городах. */
  readonly cardIds?: readonly string[];
  readonly title?: string | null;
  readonly company?: string | null;
  readonly urls?: readonly (string | null | undefined)[];
}

const GREENHOUSE = /^(?:job-)?boards(?:\.eu)?\.greenhouse\.io$/u;
/** Страница формы и страница вакансии — один адрес. */
const FORM_TAIL = /\/(?:apply|application)$/u;

const words = (value: string | null | undefined): string =>
  (value ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase('ru')
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter(Boolean)
    .join(' ');

function formKey(raw: string): string | null {
  const address = knownAtsAddress(raw);
  if (!address) return null;
  const url = new URL(address.url);
  if (GREENHOUSE.test(url.hostname)) {
    const id =
      /\/jobs\/(\d+)/u.exec(url.pathname)?.[1] ??
      url.searchParams.get('token') ??
      url.searchParams.get('gh_jid');
    if (id) return `form:greenhouse:${id}`;
  }
  const path = url.pathname.toLowerCase().replace(/\/+$/u, '').replace(FORM_TAIL, '');
  return path ? `form:${url.hostname}${path}` : null;
}

function urlKey(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const hh = hhVacancyIdFromUrl(raw);
  if (hh) return `hh:${hh}`;
  const linkedin = linkedinJobId(raw);
  return linkedin ? `linkedin:${linkedin}` : formKey(raw);
}

/** По такому ключу отклик только ищут: за вакансией он не закрепляется. */
const SEARCH_ONLY = '?';
export const isStoredKey = (key: string): boolean => !key.startsWith(SEARCH_ONLY);

const RUSSIAN: ReadonlySet<string> = new Set(RUSSIAN_LEGAL_FORMS);
/** Первым стоит обычное написание: «ООО Ромашка», «Acme Inc». */
const withForm = (name: string, form: string): readonly string[] =>
  RUSSIAN.has(form) ? [`${form} ${name}`, `${name} ${form}`] : [`${name} ${form}`];

/**
 * B986: «ООО Ромашка» и «Ромашка» — одна компания, «ООО Вектор» и «АО Вектор» — разные. Поэтому имя с
 * формой закрепляется только с ней, а без формы его лишь ищут; имя без формы ищут со всеми формами.
 */
function jobKeys(company: string | null | undefined, title: string | null | undefined): readonly string[] {
  const name = words(company);
  const job = words(title);
  if (!company || !name || !job) return [];
  const legal = splitLegalForm(company);
  const [usual, ...spellings] = legal ? withForm(words(legal.bare), legal.form) : [name];
  const searched = legal
    ? [...spellings, words(legal.bare)]
    : NAMED_FORMS.flatMap((form) => withForm(name, form));
  const stored = [name, usual ?? name];
  return [
    ...stored.map((found) => `job:${found}|${job}`),
    ...searched
      .filter((found) => !stored.includes(found))
      .map((found) => `${SEARCH_ONLY}job:${found}|${job}`),
  ];
}

/**
 * B922: по этим ключам узнаётся та же вакансия под другой карточкой, адресом или площадкой. Одна
 * компания с тем же названием — тоже одна вакансия: лучше не отправить второй, чем повторить.
 */
export function vacancyKeys({
  clusterId,
  cardIds = [],
  title,
  company,
  urls = [],
}: VacancyFacts): readonly string[] {
  const cards = [clusterId, ...cardIds].flatMap((id) => (id ? [`card:${rowIds(id)[0]}`] : []));
  return [...new Set([...cards, ...jobKeys(company, title), ...urls.map(urlKey)].flatMap((key) => key ?? []))];
}

/**
 * Ключи всех вакансий, куда отклик уже отправлен: рукой или сам, в том числе старых. Закреплённый ключ
 * стоит в обоих видах, чтобы его нашёл и такой же, и ключ для поиска.
 */
export function sentVacancyKeys(
  applications: readonly (Parameters<typeof wasSent>[0] & {
    readonly clusterId?: string | null;
    readonly vacancy?: { readonly title?: string; readonly company?: string; readonly url?: string } | null;
  })[],
): ReadonlySet<string> {
  return new Set(
    applications
      .filter(wasSent)
      .flatMap(({ clusterId, vacancy }) => vacancyKeys({ clusterId, ...vacancy, urls: [vacancy?.url] }))
      .filter(isStoredKey)
      .flatMap((key) => [key, `${SEARCH_ONLY}${key}`]),
  );
}

/** В базе лежит отпечаток: названия компаний кандидата там открыто не хранятся. */
export function vacancyKeyHash(candidateId: string, key: string): string {
  const stored = isStoredKey(key) ? key : key.slice(SEARCH_ONLY.length);
  return createHash('sha256').update(`${candidateId}\n${stored}`).digest('hex');
}
