import { t } from '../../../../../../shared/i18n/t';
import type { ReactNode } from 'react';
import { Icon, Link } from '../../../kit';
import { buildNodePath } from '../../../routes';
import { isoRowDate } from '../../format';

/** Ошибка на месте: значок, что не вышло, «Повторить». */
export function ErrorRow({
  text,
  onRetry,
}: {
  readonly text: string;
  readonly onRetry: () => void;
}) {
  return (
    <p className="vc2-err" role="alert">
      <Icon name="warn" />
      {text}
      <button className="btn vc2-line" type="button" onClick={onRetry}>
        {t('Повторить')}
      </button>
    </p>
  );
}

/** Состояние карточки: короткий заголовок, объяснение и одно действие. */
export function Notice({
  title,
  text,
  heading = false,
  steady = false,
  children,
}: {
  readonly title: string;
  readonly text: string;
  /** Заголовок всего экрана, когда кроме карточки на нём ничего нет. */
  readonly heading?: boolean;
  /** Место под две строки: от длины причины соседние блоки не двигаются. */
  readonly steady?: boolean;
  readonly children?: ReactNode;
}) {
  return (
    <section className={`vc2-card vc2-notice${steady ? ' is-steady' : ''}`} role="status">
      {heading ? <h2>{title}</h2> : null}
      <p>
        {heading ? null : <b>{title}</b>}
        {text}
      </p>
      {children}
    </section>
  );
}

/** g16z «Вакансия закрыта»: вакансию сняли, дальше — только к другим. */
export function ClosedNotice({
  closedAt,
  phone,
  heading,
}: {
  readonly closedAt?: string;
  readonly phone: boolean;
  readonly heading?: boolean;
}) {
  const day = closedAt ? isoRowDate(closedAt) : '';
  const gone = day ? t('Работодатель снял её {day}.', { day }) : t('Работодатель снял её.');
  return (
    <Notice
      title={t('Вакансия закрыта')}
      text={phone ? gone : `${gone} ${t('Похожие есть в подборке.')}`}
      heading={heading}
    >
      <Link className="btn vc2-line" to={buildNodePath('s07')}>
        {t('Смотреть вакансии')}
      </Link>
    </Notice>
  );
}

export function Skeleton({ label }: { readonly label: string }) {
  return (
    <section className="vc2-card vc2-reading" role="status" aria-busy="true">
      <p>{label}</p>
      <div className="vc2-skel" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </section>
  );
}
