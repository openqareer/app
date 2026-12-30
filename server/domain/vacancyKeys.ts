import { createHash } from 'node:crypto';
import { knownAtsAddress } from '../../shared/atsForm';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { wasSent } from '../../shared/applicationSent';
import { linkedinJobId } from '../../shared/linkedinJobId';
import { withoutLegalForm } from './legalForms';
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

/**
 * B986: «ООО Ромашка» и «Ромашка» — одна компания. Ключ без формы стоит рядом с прежним и пишется так
 * же, как ключ имени без формы: в базе лежат отпечатки, и старые отклики находятся только по нему.
 */
function jobKeys(company: string | null | undefined, title: string | null | undefined): readonly string[] {
  if (!company || !words(title)) return [];
  return [company, withoutLegalForm(company)]
    .map(words)
    .filter(Boolean)
    .map((name) => `job:${name}|${words(title)}`);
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

/** Ключи всех вакансий, куда отклик уже отправлен: рукой или сам, в том числе старых. */
export function sentVacancyKeys(
  applications: readonly (Parameters<typeof wasSent>[0] & {
    readonly clusterId?: string | null;
    readonly vacancy?: { readonly title?: string; readonly company?: string; readonly url?: string } | null;
  })[],
): ReadonlySet<string> {
  return new Set(
    applications
      .filter(wasSent)
      .flatMap(({ clusterId, vacancy }) => vacancyKeys({ clusterId, ...vacancy, urls: [vacancy?.url] })),
  );
}

/** В базе лежит отпечаток: названия компаний кандидата там открыто не хранятся. */
export function vacancyKeyHash(candidateId: string, key: string): string {
  return createHash('sha256').update(`${candidateId}\n${key}`).digest('hex');
}
