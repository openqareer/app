import { t } from '../../../../shared/i18n/t';
import { useB640Title } from '../kit/useB640Title';
import { Link } from './Link';
import { B640_HOME_PATH } from '../routes';

/** Адрес, которому не соответствует ни один экран кабинета. */
export function NotFound() {
  useB640Title(t('Такой страницы нет'));
  return (
    <div className="page" data-b640-node="not-found">
      <section className="b640-stub" aria-labelledby="b640-not-found">
        <h2 id="b640-not-found">{t('Такой страницы нет')}</h2>
        <Link className="btn is-primary" to={B640_HOME_PATH}>
          {t('Открыть «Сегодня»')}
        </Link>
      </section>
    </div>
  );
}
