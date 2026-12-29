/** Адрес перехода для журнала: только хост и путь, без параметров. */
export function redirectTarget(url: string, location: string | undefined): string | undefined {
  if (!location || !URL.canParse(location, url)) return undefined;
  const to = new URL(location, url);
  return `${to.host}${to.pathname}`;
}

export function isCareerPlugLink(url: string): boolean {
  return URL.canParse(url) && /(?:^|\.)careerplug\.com$/u.test(new URL(url).hostname);
}

/**
 * B985, временно: переход CareerPlug с вакансии не считается закрытием. Доски опустели разом, ответ
 * площадки при отказе под нагрузкой не проверен, и открытая вакансия уже снята зря. Каждое
 * удержание пишется в журнал с адресом перехода.
 */
export function holdCareerPlugRedirect(url: string, location: string): boolean {
  if (!isCareerPlugLink(url)) return false;
  const redirect = redirectTarget(url, location);
  console.info(JSON.stringify({ event: 'careerplug_redirect_held', url, redirect }));
  return true;
}
