import { HH_VPN_CHECK } from '../../../../../shared/hhVpnCheck';
import { inspectSessionPage } from '../../../connections/connectorSession';
import { showsHhVpnCheck } from '../../../connections/hhSessionPoll';
import { noteHhFailure } from '../../../connections/hhVpn';

/**
 * B868: проверка VPN могла появиться посреди шагов — тогда окно hh.ru осталось на ней. Читается
 * только открытая страница, самому hh.ru запрос не уходит.
 */
export async function noteVpnOnScreen(): Promise<boolean> {
  const page = await inspectSessionPage('hh').catch(() => null);
  const isShown = page != null && showsHhVpnCheck(page);
  if (isShown) noteHhFailure(HH_VPN_CHECK);
  return isShown;
}
