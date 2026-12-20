import { t } from '../../../../shared/i18n/t';
import type { RejectionReview } from '../../../../shared/rejectionReview';
import { InfoTip, Link } from '../kit';
import { buildNodePath } from '../routes';
import { checkCards, sinceLabel } from './model/reviewChecks';
import { reviewTitle } from './model/reviewText';
import { ReviewRejections } from './ReviewRejections';
import { meterStep } from './model/reviewMeter';

function Meter({ review }: { readonly review: RejectionReview }) {
  const { sentCount: count, threshold } = review;
  const since = sinceLabel(review.checks?.since ?? null);
  const basis = t(
    'Считаем отправленные отклики {since}: сейчас {count}, для выводов нужно {threshold}',
    { since, count, threshold },
  );
  return (
    <div className="rv-meter">
      <b className="num">
        {t('{shown} из {total}', { shown: count, total: threshold })}
        <InfoTip label={basis} text={basis} />
      </b>
      <span
        className="rv-bar"
        role="img"
        aria-label={t(
          '{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}} из {threshold} нужных',
          { count, threshold },
        )}
      >
        <i className={`rs-w-${meterStep(count, threshold)}`} />
      </span>
    </div>
  );
}

function LowLead({ review }: { readonly review: RejectionReview }) {
  return (
    <section className="rv-card rv-lead" aria-labelledby="rv-title">
      <h2 className="rv-title" id="rv-title">
        {reviewTitle(review)}
      </h2>
      {review.checks ? (
        <p className="rv-sub">
          {t('Отклики {since}. Выводы делаем от {threshold} откликов.', {
            since: sinceLabel(review.checks.since),
            threshold: review.threshold,
          })}
        </p>
      ) : null}
      <Meter review={review} />
      {review.checks ? (
        <>
          <h3 className="rv-h">{t('Три проверки уже сейчас')}</h3>
          <ol className="rv-chk">
            {checkCards(review.checks).map((card, index) => (
              <li className={index === 0 ? 'is-next' : undefined} key={card.key}>
                <span className="rv-n num" aria-hidden="true">
                  {index + 1}
                </span>
                <div className="rv-t">
                  <b>{card.title}</b>
                  <span>{card.why}</span>
                </div>
                <Link className={index === 0 ? 'btn is-primary' : 'btn'} to={card.to}>
                  {card.action}
                </Link>
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </section>
  );
}

/** Разбор при малых данных (макет g22): две колонки карточками, главное действие в первой проверке. */
export function ReviewLow({ review }: { readonly review: RejectionReview }) {
  return (
    <div className="page rv-two" data-b640-node="o07" data-b640-section="responses">
      <div className="rv-stack">
        <LowLead review={review} />
        <ReviewRejections items={review.rejections} total={review.rejectedCount} />
      </div>
      <section className="rv-card" aria-labelledby="md-next">
        <h2 className="rv-card-q" id="md-next">{t('Что будет при {threshold} откликах', { threshold: review.threshold })}</h2>
        <p className="rv-why">{t('Покажем, чего чаще всего не хватало, и что поправить в резюме.')}</p>
        <Link className="btn is-quiet rv-go" to={buildNodePath('s07')}>
          {t('Посмотреть вакансии')}
        </Link>
      </section>
    </div>
  );
}
