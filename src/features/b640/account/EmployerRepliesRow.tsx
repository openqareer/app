import { useState } from 'react';
import { t } from '../../../../shared/i18n/t';
import { isTauriEnvironment } from '../../../services/desktop/desktopBridge';
import { useHhOffered } from '../profile/hhOffer';
import {
  grantAccountCapabilityConsent,
  revokeAccountCapabilityConsent,
} from '../../account/accountCapabilityConsentApi';
import {
  CAPABILITY_CONSENT_CURRENT_VERSION,
  CAPABILITY_CONSENT_DOCUMENTS,
} from '../../legal/capabilityConsents';
import { useIsMobile } from '../kit';
import { Icon } from '../kit/Icon';
import { ConsentSwitch, useAction } from './consentParts';
import { ErrorLine } from './parts';

const VERSION = CAPABILITY_CONSENT_CURRENT_VERSION.employer_replies;

interface Props {
  readonly granted: boolean;
  readonly onChanged: () => void;
}

interface MandateProps {
  readonly items: readonly string[];
  readonly busy: boolean;
  readonly onGrant: () => void;
  readonly onClose: () => void;
}

/** Текст поручения дословно и два ответа на него (макет B947 «g2»). */
function Mandate({ items, busy, onGrant, onClose }: MandateProps) {
  const mobile = useIsMobile();
  const buttons = (
    <>
      <button
        className="btn is-primary"
        type="button"
        disabled={busy}
        aria-busy={busy || undefined}
        onClick={onGrant}
      >
        <Icon name="check" />
        {t('Поручаю')}
      </button>
      <button className="btn" type="button" onClick={onClose}>
        <Icon name="close" />
        {t('Не сейчас')}
      </button>
    </>
  );
  return (
    <li className="set-row is-block">
      <div className="confirm" role="group" aria-label={t('Поручение')}>
        {items.map((item) => (
          <p key={item}>{item}</p>
        ))}
        {mobile ? null : <div className="confirm-line">{buttons}</div>}
      </div>
      {/* 390: кнопки в закреплённой полосе, в один ряд (макет «g2»). */}
      {mobile ? <div className="act-dock">{buttons}</div> : null}
    </li>
  );
}

/**
 * Есть ли строка поручения: включить можно только там, где ответ отправят (приложение на
 * компьютере), уже данное — видно везде, чтобы отозвать. По этому же решается, есть ли группа.
 */
export function useEmployerRepliesShown(granted: boolean): boolean {
  const hh = useHhOffered();
  return hh && (granted || isTauriEnvironment());
}

/** B947: поручение отвечать работодателям. Текст открывается под строкой, выключение — сразу. */
export function EmployerRepliesRow({ granted, onChanged }: Props) {
  const [asking, setAsking] = useState(false);
  const { busy, failed, run } = useAction(() => {
    setAsking(false);
    onChanged();
  });
  if (!useEmployerRepliesShown(granted)) return null;
  const { title, items } = CAPABILITY_CONSENT_DOCUMENTS.employer_replies;
  const toggle = (checked: boolean) =>
    checked ? setAsking(true) : run(() => revokeAccountCapabilityConsent('employer_replies'));
  return (
    <>
      <li className="set-row">
        <div className="set-l">
          <span className="set-t">{title}</span>
          <span className="set-v">
            {t(
              'Само ответит о контактах, опыте и языках. О деньгах, переезде и остальном спросит вас',
            )}
          </span>
          {failed ? <ErrorLine text={t('Не сохранилось')} /> : null}
        </div>
        <ConsentSwitch label={title} checked={granted} disabled={busy} onChange={toggle} />
      </li>
      {asking && !granted ? (
        <Mandate
          items={items}
          busy={busy}
          onGrant={() => run(() => grantAccountCapabilityConsent('employer_replies', VERSION))}
          onClose={() => setAsking(false)}
        />
      ) : null}
    </>
  );
}
