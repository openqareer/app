/**
 * B911: у сайтов компаний и страниц компаний LinkedIn пропажа из списка не значит «закрыта»:
 * карточку снимает только её страница. Чтение берёт начало списка (сайт — первую страницу,
 * LinkedIn — не больше 5 по 10), а считалось полным: 22–24.12 так снято 16 тыс. карточек сайтов.
 */
import { holdsAbsenceRemoval } from './atsOpenAge';
import type { LinkProbe } from './linkLivenessProbe';

export function closesByPageOnly(sourceId: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return (
    sourceId.startsWith('src-company-site-') ||
    sourceId.startsWith('src-company-li-') ||
    holdsAbsenceRemoval(sourceId, env)
  );
}

/** Выключатель снятия этим путём; чтение и остальные проверки идут как шли. */
export function pageRemovalEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.OPENQAREER_SITE_PAGE_REMOVAL !== 'off';
}

/** Здесь переход не говорит о закрытии: только 404, 410, надпись на странице и метка закрытия. */
export function strictClosureProbe(probe: LinkProbe): LinkProbe {
  return async (url) => {
    const outcome = await probe(url);
    const { status } = outcome;
    // Переход с явной меткой закрытия проба уже назвала закрытием.
    const redirected =
      status !== undefined && status >= 300 && status < 400 && outcome.pageSignal !== 'closed';
    return redirected ? { error: 'redirect_is_not_closure' } : outcome;
  };
}
