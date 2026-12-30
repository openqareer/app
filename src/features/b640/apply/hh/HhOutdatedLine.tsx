import { t } from '../../../../../shared/i18n/t';
import { Button, StatusLine } from '../../kit';
import type { HhOutdated } from './useHhResumes';

/** B982: копия резюме старая — вместо правок сказано, что с этим делать. */
export function HhOutdatedLine({ outdated, onRetry }: { readonly outdated: HhOutdated; readonly onRetry: () => void }) {
  if (outdated === 'site') {
    return <StatusLine state="err" text={t('Резюме hh.ru давно не читали. Откройте отклик в приложении.')} />;
  }
  if (outdated !== 'failed') return null;
  return (
    <StatusLine
      state="err"
      text={t('Резюме hh.ru не перечиталось, правки не готовы.')}
      action={
        <Button size="sm" onClick={onRetry}>
          {t('Повторить')}
        </Button>
      }
    />
  );
}
