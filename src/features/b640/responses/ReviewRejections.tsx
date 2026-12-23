import { t } from '../../../../shared/i18n/t';
import type { RejectionReviewItem } from '../../../../shared/rejectionReview';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { longDate } from './model/responseRow';
import { guessLine, rejectionsTitle } from './model/reviewText';

interface ReviewRejectionsProps {
  readonly items: readonly RejectionReviewItem[];
  /** Всего отказов: список показывает не больше 20. */
  readonly total: number;
}

/** Отказы разбора (макеты g22 и g22r): отметить причину или открыть отклик. */
export function ReviewRejections({ items, total }: ReviewRejectionsProps) {
  if (items.length === 0) return null;
  return (
    <section className="rv-card" aria-labelledby="rj-title">
      <h2 className="rv-card-h" id="rj-title">
        {rejectionsTitle(items, total)}
      </h2>
      <ul className="rv-list">
        {items.map((item) => {
          const to = `${buildNodePath('o01c', { responseId: item.applicationId })}?from=review`;
          return (
            <li key={item.applicationId}>
              <div className="rv-t">
                <b>{item.title || t('Без названия')}</b>
                <span>{[item.company, longDate(item.rejectedAt)].filter(Boolean).join(' · ')}</span>
                {item.guess ? <span>{guessLine(item.guess)}</span> : null}
              </div>
              <div className="rv-act">
                <Link className="btn is-quiet" to={to}>
                  {t('Отметить, чего не хватило')}
                </Link>
                <Link
                  className="icon-btn ib"
                  to={buildNodePath('o01c', { responseId: item.applicationId })}
                  aria-label={t('Открыть отклик: {name}', { name: item.company ?? item.title })}
                >
                  <Icon name="right" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
