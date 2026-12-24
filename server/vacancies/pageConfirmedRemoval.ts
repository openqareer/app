/**
 * B911: где пропажа из списка не значит «закрыта», карточку снимает только её страница.
 *
 * Teamtailor и Factorial прячут открытые вакансии из списка (24.12: 8 из 50 снятых Teamtailor
 * открыты с формой отклика). Сайты компаний читаются окном с потолком (50–100 вакансий), а чтение
 * считалось полным: 22–24.12 снято 16 347 карточек, по выборке большинство открыты.
 */
import type { VacancyLink } from './vacancyPoolStore';

const BY_PAGE_ONLY = /^(?:src-company-site-|(?:ats|src-fh)-(?:teamtailor|factorial)-)/;

export function closesByPageOnly(sourceId: string): boolean {
  return BY_PAGE_ONLY.test(sourceId);
}

const address = (url: string): string => url.split('?')[0]!.replace(/\/+$/, '');

export interface Unlisted {
  /** Записи, чьего адреса в списке нет: остаются до ответа их страницы. */
  readonly absent: number;
  /** Записи, чей адрес пришёл под другим номером: это двойники новой. */
  readonly renamed: readonly VacancyLink[];
}

export function unlistedRows(
  existing: readonly VacancyLink[],
  listed: readonly { readonly id: string; readonly url?: string }[],
): Unlisted {
  const ids = new Set(listed.map(({ id }) => id));
  const urls = new Set(listed.flatMap(({ url }) => (url ? [address(url)] : [])));
  const gone = existing.filter(({ id }) => !ids.has(id));
  const renamed = gone.filter((link) => link.url && urls.has(address(link.url)));
  return { absent: gone.length - renamed.length, renamed };
}
