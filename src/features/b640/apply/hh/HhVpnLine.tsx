import { useState } from 'react';
import { t } from '../../../../../shared/i18n/t';
import { hhVpnText } from '../../../connections/hhVpn';
import { StatusLine } from '../../kit';
import { retryHhRead } from './hhDesktop';

/** B868: причина рядом с отправкой; повтор — только по нажатию. */
export function HhVpnLine() {
  const [busy, setBusy] = useState(false);
  const retry = () => {
    setBusy(true);
    // Отказ уже виден этой же строкой.
    void retryHhRead()
      .catch(() => undefined)
      .finally(() => setBusy(false));
  };
  const again = (
    <button className="res-act" type="button" disabled={busy} onClick={retry}>
      {t('Повторить')}
    </button>
  );
  return <StatusLine state={busy ? 'wait' : 'err'} text={hhVpnText()} action={again} />;
}
