import type { RejectionReview, RejectionReviewItem } from '../../../../shared/rejectionReview';
import { Icon, InfoTip, Link } from '../kit';
import { buildNodePath } from '../routes';
import { longDate, pluralRu } from './model/responseRow';
import { checkCards } from './model/reviewChecks';
import { guessLine, rejectionsTitle, reviewTitle } from './model/reviewText';
import { meterStep } from './model/reviewMeter';

const FORMS = ['отклик', 'отклика', 'откликов'] as const;

function Meter({ review }: { readonly review: RejectionReview }) {
  const { sentCount: count, threshold } = review;
  const since = longDate(review.checks?.since);
  const basis = `Считаем отправленные отклики с ${since}: сейчас ${count}, для выводов нужно ${threshold}`;
  return (
    <div className="rv-meter">
      <b className="num">
        {`${count} из ${threshold}`}
        <InfoTip label={basis} text={basis} />
      </b>
      <span
        className="rv-bar"
        role="img"
        aria-label={`${count} ${pluralRu(count, FORMS)} из ${threshold} нужных`}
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
        <p className="rv-sub">{`Отклики с ${longDate(review.checks.since)}. Выводы делаем от ${review.threshold} откликов.`}</p>
      ) : null}
      <Meter review={review} />
      {review.checks ? (
        <>
          <h3 className="rv-h">Три проверки уже сейчас</h3>
          <ol className="rv-chk">
            {checkCards(review.checks).map((card, index) => (
              <li key={card.key}>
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

function LowRejections({
  items,
  total,
}: {
  readonly items: readonly RejectionReviewItem[];
  readonly total: number;
}) {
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
                <b>{item.title || 'Без названия'}</b>
                <span>{[item.company, longDate(item.rejectedAt)].filter(Boolean).join(' · ')}</span>
                {item.guess ? <span>{guessLine(item.guess)}</span> : null}
              </div>
              <div className="rv-act">
                <Link className="btn is-quiet" to={to}>
                  Отметить, чего не хватило
                </Link>
                <Link
                  className="icon-btn ib"
                  to={buildNodePath('o01c', { responseId: item.applicationId })}
                  aria-label={`Открыть отклик: ${item.company ?? item.title}`}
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

/** Разбор при малых данных (макет g22): две колонки карточками, главное действие в первой проверке. */
export function ReviewLow({ review }: { readonly review: RejectionReview }) {
  return (
    <div className="page rv-two" data-b640-node="o07" data-b640-section="responses">
      <div className="rv-stack">
        <LowLead review={review} />
        <LowRejections items={review.rejections} total={review.rejectedCount} />
      </div>
      <section className="rv-card" aria-labelledby="md-next">
        <h2 className="rv-card-q" id="md-next">{`Что будет при ${review.threshold} откликах`}</h2>
        <p className="rv-why">Покажем, чего чаще всего не хватало, и что поправить в резюме.</p>
        <Link className="btn is-quiet rv-go" to={buildNodePath('s07')}>
          Посмотреть вакансии
        </Link>
      </section>
    </div>
  );
}
