import type { ApplyTarget } from './applyTarget';

/** B787: площадки, форму которых приложение заполняет само. Точный адрес проверяет приложение. */
const HOSTS =
  /^(?:(?:job-)?boards(?:\.eu)?\.greenhouse\.io|jobs\.ashbyhq\.com|jobs(?:\.eu)?\.lever\.co|apply\.workable\.com|jobs\.smartrecruiters\.com|recruiting\.paylocity\.com|jobs\.dayforcehcm\.com|(?:www\.)?careers-page\.com|[a-z0-9-]+\.(?:recruitee|teamtailor|pinpointhq|bamboohr)\.com|[a-z0-9-]+\.[a-z]{2}\.teamtailor\.com|[a-z0-9-]+\.breezy\.hr|[a-z0-9-]+\.applytojob\.com|[a-z0-9-]+\.zohorecruit\.(?:com|eu|in|com\.au)|[a-z0-9-]+\.jobs\.personio\.(?:de|com))$/u;

export interface AtsAddress {
  readonly url: string;
  readonly host: string;
}

export const parseHttpsUrl = (value: string | null | undefined): URL | null => {
  const url = value && URL.canParse(value) ? new URL(value) : null;
  return url?.protocol === 'https:' && !url.username && !url.password ? url : null;
};

/** Адрес узнанной площадки; любой другой сайт — `null`. */
export function knownAtsAddress(value: string | null | undefined): AtsAddress | null {
  const url = parseHttpsUrl(value);
  // Доску знает сервер: её форма уже в `formUrl`. Параметрам адреса вакансии веры нет.
  return url && !url.port && HOSTS.test(url.hostname) ? { url: url.href, host: url.hostname } : null;
}

/** Форма узнанной площадки по цели отклика, затем по адресу вакансии. */
export function knownAtsForm(
  target: ApplyTarget | null | undefined,
  url: string | null | undefined,
): AtsAddress | null {
  const formUrl = target && !target.needsRedirect ? target.formUrl : null;
  return knownAtsAddress(formUrl) ?? knownAtsAddress(url);
}
