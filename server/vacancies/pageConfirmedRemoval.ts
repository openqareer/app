/**
 * B911: у сайтов компаний пропажа из списка не значит «закрыта»: карточку снимает только её
 * страница. Чтение берёт первую страницу сайта (50–100 вакансий), а считалось полным: 22–24.12
 * так снято 16 тыс. карточек.
 */
import type { LinkProbe } from './linkLivenessProbe';
import type { VacancyLink } from './vacancyPoolStore';

export function closesByPageOnly(sourceId: string): boolean {
  return sourceId.startsWith('src-company-site-');
}

/** Выключатель снятия этим путём; чтение и остальные проверки идут как шли. */
export function pageRemovalEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.OPENQAREER_SITE_PAGE_REMOVAL !== 'off';
}

/** Здесь переход не говорит о закрытии: только 404, 410 и надпись на самой странице. */
export function strictClosureProbe(probe: LinkProbe): LinkProbe {
  return async (url) => {
    const outcome = await probe(url);
    const { status } = outcome;
    const redirected = status !== undefined && status >= 300 && status < 400;
    return redirected ? { error: 'redirect_is_not_closure' } : outcome;
  };
}

export interface Unlisted {
  /** Записи, чьего адреса в списке нет: остаются до ответа их страницы. */
  readonly absent: number;
  /** Записи, чей адрес в этом же чтении пришёл под другим номером. */
  readonly renamed: readonly VacancyLink[];
}

export function unlistedRows(
  existing: readonly VacancyLink[],
  listed: readonly { readonly id: string; readonly url?: string }[],
): Unlisted {
  const ids = new Set(listed.map(({ id }) => id));
  const urls = new Set(listed.map(({ url }) => url));
  const gone = existing.filter(({ id }) => !ids.has(id));
  const renamed = gone.filter((link) => link.url && urls.has(link.url));
  return { absent: gone.length - renamed.length, renamed };
}
