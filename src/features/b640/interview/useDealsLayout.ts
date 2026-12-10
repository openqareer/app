import { useNarrowScreen } from '../career/useNarrowScreen';
import { useWideList } from '../vacancies/list/useWideList';

/**
 * Шапка «Интервью» и «Офферов» по макетам B821: на телефоне (390) и на широком экране (1440) она
 * одна — название с выбором интервью и «Открыть отклик»; ряд шагов вместо неё остаётся только
 * на средних окнах.
 */
export function useDealsHead(): boolean {
  const wide = useWideList();
  const phone = useNarrowScreen();
  return wide || phone;
}

/** Широкий экран: единственный ряд вкладок раздела, без отдельного ряда шагов. */
export function useDealsWide(): boolean {
  return useWideList();
}
