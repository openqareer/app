import './styles';
import { t } from '../../../shared/i18n/t';
import { sessionErrorText } from '../onboarding/firstRunSpecialState';
import { Button } from './kit/Button';
import { readStoredTheme } from './theme';

/**
 * B874: вход не проверился в приложении на другом языке. Прежний кабинет с этим состоянием
 * не переведён, поэтому ошибка показана в стиле нового.
 */
export function DesktopSessionError({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div className="b640" data-theme={readStoredTheme()}>
      <main className="page">
        <section className="b640-stub" role="alert">
          <p>{sessionErrorText()}</p>
          <Button variant="primary" onClick={onRetry}>
            {t('Повторить')}
          </Button>
        </section>
      </main>
    </div>
  );
}
