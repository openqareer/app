import { keepsPostingId } from './linkLivenessProbe';

interface GoneTarget {
  readonly host: RegExp;
  readonly target: (to: URL) => boolean;
  /**
   * Переход на главную или список доски: считается только на том же хосте. Уход на главную самой
   * площадки выглядит так же, как блокировка, и ничего не подтверждает.
   */
  readonly sameBoard?: true;
}

/**
 * B985: куда площадка уводит с закрытой вакансии. В список входит только переход, проверенный на
 * закрытых вакансиях этой площадки и не встреченный у открытых. Всё остальное (вход, согласие на
 * cookie, выбор страны, чужой домен, незнакомая площадка) ничего не подтверждает.
 */
const GONE_TARGETS: readonly GoneTarget[] = [
  { host: /(?:^|\.)greenhouse\.io$/u, target: (to) => to.searchParams.has('error') },
  {
    host: /(?:^|\.)workable\.com$/u,
    target: (to) => to.pathname === '/oops' || to.searchParams.has('not_found'),
  },
  { host: /(?:^|\.)paylocity\.com$/u, target: (to) => /\/jobnotfound\/?$/iu.test(to.pathname) },
  {
    host: /(?:^|\.)bamboohr\.com$/u,
    target: (to) => /^\/careers\/?$/u.test(to.pathname),
    sameBoard: true,
  },
  { host: /(?:^|\.)breezy\.hr$/u, target: (to) => to.pathname === '/', sameBoard: true },
  { host: /(?:^|\.)careerplug\.com$/u, target: (to) => to.pathname === '/', sameBoard: true },
  {
    host: /(?:^|\.)recruitee\.com$/u,
    target: (to) => to.pathname === '/careers_not_hosted',
  },
];

/** Площадка — это домен: поддомен работодателя и общий сайт площадки у неё один. */
const platformOf = (url: URL): string => url.hostname.split('.').slice(-2).join('.');

export function saysGone(from: URL, to: URL): boolean {
  if (platformOf(from) !== platformOf(to)) return false;
  return GONE_TARGETS.some(
    ({ host, target, sameBoard }) =>
      host.test(from.hostname) && (!sameBoard || from.hostname === to.hostname) && target(to),
  );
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
