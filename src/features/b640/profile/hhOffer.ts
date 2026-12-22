import { isRussianInterface } from '../../../../shared/i18n/dates';
import { getConnections, type CandidateConnection } from '../../coach/coachApi';
import { useLoad } from '../today/useLoad';

/**
 * B845: предлагать ли hh.ru. Решает сервер (`offered: false`); не по-русски ждём его ответа,
 * чтобы у иностранца строка hh.ru не мелькала. `null` — подключения ещё не прочитаны.
 */
export function hhOffered(connections: readonly CandidateConnection[] | null): boolean {
  if (isRussianInterface()) return true;
  return connections !== null && !connections.some((item) => item.offered === false);
}

const readUnlessRussian = (): Promise<CandidateConnection[]> =>
  isRussianInterface() ? Promise.resolve([]) : getConnections().catch(() => []);

/** Для экранов, где подключения ради hh.ru больше ни за чем не читаются. */
export function useHhOffered(): boolean {
  const load = useLoad(readUnlessRussian);
  return hhOffered(load.state === 'ready' ? load.data : null);
}
