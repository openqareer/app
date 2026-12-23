import { rich } from '../../i18n/rich';
import { t } from '../../../../shared/i18n/t';
import type { TariffQuotaPlanId } from '../../tariffs/tariffQuotaApi';
import { payUrl, TARIFF_TIERS } from '../account/billingModel';
import { Icon, Link } from '../kit';
import { useMockupLayout } from '../companies/useMockupLayout';
import './states-390.css';

/** t04: пробных интервью на тарифе нет или они закончились — переход на тариф, где они есть. */
export function TrainingUpgrade({ planId }: { readonly planId: TariffQuotaPlanId }) {
  const tier = TARIFF_TIERS.find((item) => item.id === planId);
  const narrow = useMockupLayout();
  if (!tier || tier.id === 'free') return null;
  return (
    <section className="pm-block" aria-label={t('Пробные интервью')}>
      <div className="pm-hint">
        <span>
          {rich(
            narrow
              ? t('Пробные интервью с {plan} · <b>{count}</b> в месяц', { plan: tier.name, count: tier.interviews })
              : t('Пробные интервью — с {plan} · <b>{count}</b> в месяц', { plan: tier.name, count: tier.interviews }),
            { b: (text) => <b className="num">{text}</b> },
          )}
        </span>
        <div className="actions">
          <Link className={narrow ? 'btn' : 'btn is-primary'} to={payUrl(tier.id)}>
            {narrow ? null : <Icon name="wallet" />}
            {t('Перейти на {plan}', { plan: tier.name })}
          </Link>
        </div>
      </div>
    </section>
  );
}
