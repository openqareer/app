import { t } from '../../../../../shared/i18n/t';
import { DESKTOP_DOWNLOAD_PATH, WINDOWS_DOWNLOAD_PATH } from '../../../site/DesktopDownload';
import { Button, StatusLine } from '../../kit';
import type { HhOutdated } from './useHhResumes';

/** Открыть установленное приложение с сайта нечем: ведём на его загрузку, как экраны площадок. */
function AppLine() {
  const href = navigator.userAgent.includes('Windows') ? WINDOWS_DOWNLOAD_PATH : DESKTOP_DOWNLOAD_PATH;
  return (
    <p className="re-line" role="status">
      <span>{t('Правки к резюме hh.ru готовит приложение OpenQareer')}</span>
      <a className="btn is-sm" href={href} download>
        {t('Открыть приложение')}
      </a>
    </p>
  );
}

/** B982: копия резюме старая — вместо правок сказано, что с этим делать. */
export function HhOutdatedLine({ outdated, onRetry }: { readonly outdated: HhOutdated; readonly onRetry: () => void }) {
  if (outdated === 'site') return <AppLine />;
  if (outdated !== 'failed') return null;
  return (
    <StatusLine
      state="err"
      text={t('Не удалось открыть ваше резюме на hh.ru')}
      action={
        <Button size="sm" onClick={onRetry}>
          {t('Повторить')}
        </Button>
      }
    />
  );
}
