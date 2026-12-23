/**
 * B868: вместо своей страницы hh.ru отдаёт проверку VPN (`/vpncheeck`, ответ 451). Её не обходим и
 * сами не повторяем: причину видит человек, следующая попытка — по нажатию или по расписанию.
 */
export const HH_VPN_CHECK = 'hh_vpn_check';

export function isHhVpnCheckUrl(url: string): boolean {
  return /^https:\/\/(?:[a-z0-9-]+\.)*hh\.ru\/vpnche+ck(?:[/?#]|$)/iu.test(url);
}

/** Отказ чтения или команды приложения: код приходит строкой или ошибкой. */
export function isHhVpnCheck(reason: unknown): boolean {
  const text = reason instanceof Error ? reason.message : String(reason ?? '');
  return text.split(':')[0]!.trim() === HH_VPN_CHECK;
}
