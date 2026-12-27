import { keepsPostingId } from './linkLivenessProbe';

/**
 * B985: куда площадка уводит с закрытой вакансии. В список входит только то, куда по замеру 27.12
 * не ушла ни одна из десяти заведомо открытых вакансий той же площадки. Всё остальное (вход,
 * согласие на cookie, выбор страны, чужой домен, незнакомая площадка) ничего не подтверждает.
 */
const GONE_TARGETS: ReadonlyArray<readonly [host: RegExp, target: (to: URL) => boolean]> = [
  [/(?:^|\.)greenhouse\.io$/u, (to) => to.searchParams.has('error')],
  [/(?:^|\.)workable\.com$/u, (to) => to.pathname === '/oops' || to.searchParams.has('not_found')],
  [/(?:^|\.)paylocity\.com$/u, (to) => /\/jobnotfound\/?$/iu.test(to.pathname)],
  [/(?:^|\.)bamboohr\.com$/u, (to) => /^\/careers\/?$/u.test(to.pathname)],
  [/(?:^|\.)breezy\.hr$/u, (to) => to.pathname === '/'],
  [/(?:^|\.)careerplug\.com$/u, (to) => to.pathname === '/'],
  [/(?:^|\.)recruitee\.com$/u, (to) => /^\/(?:careers_not_hosted)?$/u.test(to.pathname)],
];

/** Площадка — это домен: поддомен работодателя и общий сайт площадки у неё один. */
const platformOf = (url: URL): string => url.hostname.split('.').slice(-2).join('.');

export function saysGone(from: URL, to: URL): boolean {
  if (platformOf(from) !== platformOf(to)) return false;
  return GONE_TARGETS.some(([host, target]) => host.test(from.hostname) && target(to));
}

/**
 * Идти ли за переходом: адрес держит номер объявления, либо это join.com, где имя вакансии в
 * адресе меняется, а закрытая кончается ответом 410 (открытые по замеру отвечают 200).
 */
export function followsPosting(from: URL, to: URL): boolean {
  if (keepsPostingId(from, to)) return true;
  return from.hostname === 'join.com' && to.hostname === 'join.com'
    ? to.pathname.startsWith('/companies/')
    : false;
}
