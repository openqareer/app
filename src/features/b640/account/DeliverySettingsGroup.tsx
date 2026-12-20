import { t } from '../../../../shared/i18n/t';
import { useId, useState } from 'react';
import { useIsMobile } from '../kit';
import { InfoTip } from '../kit/InfoTip';
import { SegControl, type SegOption } from '../kit/SegControl';
import { Switch } from '../kit/Settings';
import {
  getDeliverySettings,
  putDeliverySettings,
  type DeliveryFrequency,
  type DeliverySettings,
} from './deliverySettingsApi';
import { ErrorLine, useLoad } from './parts';

const FREQUENCIES: readonly SegOption<DeliveryFrequency>[] = [
  { value: 'immediate', label: t('Сразу') },
  { value: 'daily', label: t('Раз в день') },
  { value: 'weekly', label: t('Раз в неделю') },
];

/** Подсказка как в макете g35: без перечня каналов. */
const HIDE_HINT = t('На заблокированном экране и в письме будет «Ответ работодателя».');

/** Значение меняется сразу; сбой сохранения возвращает прежнее и показан на месте. */
function useSave(settings: DeliverySettings, replace: (value: DeliverySettings) => void) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  async function save(next: DeliverySettings) {
    if (saving) return;
    setSaving(true);
    setFailed(false);
    replace(next);
    try {
      replace(await putDeliverySettings(next));
    } catch {
      replace(settings);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  return { saving, failed, save };
}

interface HideCompanyProps {
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly onChange: (checked: boolean) => void;
}

/** На телефоне пояснение стоит под названием (g35), на широком экране — в подсказке. */
function HideCompanyRow({ checked, disabled, onChange }: HideCompanyProps) {
  const hideId = useId();
  const isMobile = useIsMobile();
  return (
    <li className="set-row">
      <div className="set-l">
        <span className="set-t" id={hideId}>
          {t('Не показывать название компании')}{' '}
          {isMobile ? null : <InfoTip label={t('Что увидят вместо названия')} text={HIDE_HINT} />}
        </span>
        {isMobile ? <span className="set-v">{HIDE_HINT}</span> : null}
      </div>
      <div className="set-r">
        <Switch labelledBy={hideId} checked={checked} disabled={disabled} onChange={onChange} />
      </div>
    </li>
  );
}

function DeliveryRows({
  settings,
  replace,
}: {
  readonly settings: DeliverySettings;
  readonly replace: (value: DeliverySettings) => void;
}) {
  const { saving, failed, save } = useSave(settings, replace);
  return (
    <>
      {failed ? <ErrorLine text={t('Настройка не сохранилась')} /> : null}
      <ul className="set-list">
        <li className="set-row is-stack">
          <div className="set-l">
            <span className="set-t">{t('Как часто')}</span>
          </div>
          <div className="set-r">
            <SegControl
              label={t('Как часто')}
              name="delivery-frequency"
              variant="sec-seg"
              value={settings.frequency}
              options={FREQUENCIES}
              onChange={(frequency) => void save({ ...settings, frequency })}
            />
          </div>
        </li>
        <HideCompanyRow
          checked={settings.hideCompany}
          disabled={saving}
          onChange={(hideCompany) => void save({ ...settings, hideCompany })}
        />
      </ul>
    </>
  );
}

/** n02: «Как часто» и «Не показывать название компании» под таблицей событий. */
export function DeliverySettingsGroup() {
  const load = useLoad(getDeliverySettings);
  return (
    <section className="set-group ntx-how" aria-label={t('Как присылать')}>
      <h2 className="set-h">{t('Как присылать')}</h2>
      {load.state === 'error' ? (
        <ErrorLine text={t('Настройки не загрузились')} onRetry={load.retry} />
      ) : null}
      {load.state === 'ready' ? <DeliveryRows settings={load.data} replace={load.replace} /> : null}
    </section>
  );
}
