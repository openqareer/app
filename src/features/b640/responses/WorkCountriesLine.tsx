import { t } from '../../../../shared/i18n/t';
import { conditionsPath } from '../career/careerPaths';
import { Link, StatusLine } from '../kit';

/** B922: вакансии пропускаются, потому что неизвестно, где кандидат вправе работать. */
export function WorkCountriesLine({ onLeave }: { readonly onLeave: () => void }) {
  return (
    <StatusLine
      state="err"
      text={t('Укажите страны, где у вас есть право на работу')}
      action={
        <Link className="btn is-sm" to={conditionsPath('work-countries')} onClick={onLeave}>
          {t('Указать')}
        </Link>
      }
    />
  );
}
