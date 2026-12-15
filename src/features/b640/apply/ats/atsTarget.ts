import type { ManualApplyReason } from '../../../../../shared/manualApply';
import type { ApplyChannel, ApplyTarget } from '../../../../../shared/applyTarget';

/** B787: площадки, форму которых приложение заполняет само. Точный адрес проверяет приложение. */
const HOSTS =
  /^(?:(?:job-)?boards(?:\.eu)?\.greenhouse\.io|jobs\.ashbyhq\.com|jobs(?:\.eu)?\.lever\.co|apply\.workable\.com|jobs\.smartrecruiters\.com|[a-z0-9-]+\.(?:recruitee|teamtailor|pinpointhq|bamboohr)\.com|[a-z0-9-]+\.[a-z]{2}\.teamtailor\.com|[a-z0-9-]+\.breezy\.hr)$/u;

const parse = (value: string | null | undefined): URL | null => {
  const url = value && URL.canParse(value) ? new URL(value) : null;
  return url?.protocol === 'https:' && !url.username && !url.password ? url : null;
};

export interface AtsAddress {
  readonly url: string;
  readonly host: string;
  /** Компания на площадке: по ней приложение проверяет, что домен принадлежит площадке. */
  readonly board?: string;
}

function knownAddress(value: string | null | undefined): AtsAddress | null {
  const url = parse(value);
  // Доску знает сервер: её форма уже в `formUrl`. Параметрам адреса вакансии веры нет.
  return url && HOSTS.test(url.hostname) ? { url: url.href, host: url.hostname } : null;
}

/** Каналы сайта работодателя: чья там форма, приложение узнаёт по самой странице. */
const EMPLOYER_SITE: ReadonlySet<ApplyChannel> = new Set([
  'site',
  'greenhouse',
  'ashby',
  'lever',
  'workable',
  'smartrecruiters',
  'recruitee',
  'teamtailor',
  'breezy',
  'bamboohr',
]);

function employerSiteAddress(target: ApplyTarget | null | undefined): AtsAddress | null {
  if (!target || target.needsRedirect || !EMPLOYER_SITE.has(target.channel)) return null;
  const url = parse(target.formUrl);
  if (!url) return null;
  const board = target.board ? { board: target.board } : {};
  return { url: url.href, host: url.hostname, ...board };
}

/** Адрес формы: узнанной площадки (цель отклика, затем адрес вакансии) или сайта работодателя. */
export function atsAddressOf(
  target: ApplyTarget | null | undefined,
  url: string | null,
): AtsAddress | null {
  const formUrl = target && !target.needsRedirect ? target.formUrl : null;
  return knownAddress(formUrl) ?? knownAddress(url) ?? employerSiteAddress(target);
}

/** Площадки со своим путём отклика: hh.ru из приложения, LinkedIn — своя очередь. */
const OWN_WAY: ReadonlySet<ApplyChannel> = new Set(['hh', 'linkedin']);
const REASONS: Partial<Record<ApplyChannel, ManualApplyReason>> = {
  workday: 'account_required',
  icims: 'account_required',
  email: 'email',
  telegram: 'telegram',
};

/**
 * Почему отклик отправляет сам кандидат (B787-4); `null` — у площадки свой путь. Нераскрытый
 * трекер тоже встаёт в очередь: там письмо, резюме и ссылка.
 */
export function ownSiteReason(target: ApplyTarget | null | undefined): ManualApplyReason | null {
  if (!target || OWN_WAY.has(target.channel)) return null;
  return REASONS[target.channel] ?? 'other';
}
