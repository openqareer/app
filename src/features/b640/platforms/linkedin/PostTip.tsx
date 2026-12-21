import { InfoTip } from '../../kit';
import { useTariffQuotas } from '../../../tariffs/useTariffQuotas';
import { t } from '../../../../../shared/i18n/t';

/**
 * ⓘ «О посте» у названия черновика (a03b): остаток черновиков LinkedIn за месяц.
 * Остатка нет (без тарифа, без ограничений, не прочитался) — подсказки нет.
 */
export function PostTip() {
  const summary = useTariffQuotas();
  const quota = summary?.unlimited
    ? undefined
    : summary?.quotas.find((item) => item.key === 'linkedin_drafts');
  if (!quota || quota.limit === null || quota.limit <= 0) return null;
  return (
    <InfoTip
      label={t('О посте')}
      text={t('Ваши посты: осталось {remaining} из {limit} в этом месяце.', {
        remaining: quota.remaining,
        limit: quota.limit,
      })}
    />
  );
}
