import { useState } from 'react';
import { t } from '../../../../shared/i18n/t';
import { grantAccountCapabilityConsent } from '../../account/accountCapabilityConsentApi';
import { CAPABILITY_CONSENT_CURRENT_VERSION } from '../../legal/capabilityConsents';
import { ConsentDialog, useAction } from '../account/consentParts';
import { Button, StatusLine } from '../kit';

const SEEN_KEY = 'oq.responses.termsOffer';
const VERSION = CAPABILITY_CONSENT_CURRENT_VERSION.actions_on_behalf;

export function isTermsOfferSeen(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === VERSION;
  } catch {
    return false;
  }
}

function rememberSeen(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, VERSION);
  } catch {
    // Без хранилища предложение вернётся при следующем входе.
  }
}

/** B1012: новая редакция согласия предлагается один раз; отказ автоотклики не останавливает. */
export function TermsOffer({ onDone }: { readonly onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const { busy, failed, run } = useAction(() => {
    setOpen(false);
    onDone();
  });
  const later = () => {
    rememberSeen();
    onDone();
  };
  return (
    <>
      <StatusLine
        className="ot-auto-note"
        state="wait"
        text={t('Обновите согласие, чтобы откликаться и там, где сайт просит принять его условия')}
        action={
          <>
            <Button size="sm" onClick={() => setOpen(true)}>
              {t('Обновить согласие')}
            </Button>
            <Button size="sm" variant="quiet" onClick={later}>
              {t('Не сейчас')}
            </Button>
          </>
        }
      />
      <ConsentDialog
        capability="actions_on_behalf"
        open={open}
        busy={busy}
        failed={failed}
        onGrant={() => run(() => grantAccountCapabilityConsent('actions_on_behalf', VERSION, { renew: true }))}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
