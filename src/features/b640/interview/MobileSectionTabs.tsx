import { RESPONSES_TABS } from '../routes/responses';
import { buildNodePath } from '../routes';
import { useMockupLayout } from '../companies/useMockupLayout';
import { SecTabs } from '../shell/SecTabs';
import { useResponsesTabCounts, withTabCounts } from '../shell/useResponsesTabCounts';

/**
 * 390 (макеты B821): над пробным интервью, тренировкой, разбором и условиями оффера стоят те же
 * вкладки «Отклики · Интервью · Офферы», что оболочка рисует над I1 и O6.
 */
export function MobileSectionTabs({ current }: { readonly current: 'i01' | 'o06' }) {
  const counts = useResponsesTabCounts(useMockupLayout());
  const tabs = withTabCounts(RESPONSES_TABS.tabs, counts).map((tab) => ({
    label: tab.label,
    count: tab.count,
    path: buildNodePath(tab.code, { ...tab.params }),
    current: tab.code === current,
  }));
  return <SecTabs set="responses" label={RESPONSES_TABS.label} tabs={tabs} />;
}
