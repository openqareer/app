import { t } from '../../../../../shared/i18n/t';
import type { PlanItem } from '../footprintModel';

/** Слово после «По»: «имени», «почте»; другой язык ставит его в свою фразу. */
const KIND_WORDS: Partial<Record<PlanItem['kind'], string>> = {
  name: t('имени'),
  username: t('нику'),
  email: t('почте'),
};

/** «По имени, почте и 2 ссылкам» — по чему шла последняя проверка; нечего назвать — `null`. */
export function searchedBy(
  plan: readonly PlanItem[],
  selectedQueryIds: readonly string[],
): string | null {
  const selected = new Set(selectedQueryIds);
  const used = plan.filter((item) => selected.has(item.id));
  const words = [...new Set(used.flatMap((item) => KIND_WORDS[item.kind] ?? []))];
  const links = new Set(used.filter((item) => item.kind === 'profile_url').map((i) => i.preview));
  const all =
    links.size > 0 ? [...words, t('{size, plural, one {# ссылке} few {# ссылкам} many {# ссылкам} other {# ссылкам}}', { size: links.size })] : words;
  if (all.length === 0) return null;
  const head = all.slice(0, -1).join(', ');
  const last = all.at(-1) ?? '';
  return head ? t('По {head} и {last}', { head, last }) : t('По {last}', { last });
}
