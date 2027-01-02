import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import { isWindowsSystem } from '../../../site/DesktopDownload';
import type { TodayNextInterview } from '../../../today/todayApi';
import { Icon, Link } from '../../kit';
import { buildNodePath } from '../../routes';
import type { AfterInterview } from '../afterInterviewModel';
import type { ResponseEvent } from '../responseEventsModel';
import { CalmCard, Go } from './cards';
import type { OfferNotice } from './wideModel';

/** События дня над главным делом: отклик не дошёл, прошло интервью, пришёл оффер. */

export function FailedCard({ event }: { readonly event: ResponseEvent }) {
  return (
    <section className="td-card">
      <p className="td-err">
        <Icon name="warn" />
        <span>
          {event.employer
            ? t('Отклик в «{employer}» не дошёл.', { employer: event.employer })
            : t('Отклик на «{role}» не дошёл.', { role: event.role })}
        </span>
      </p>
      <div className="td-calm-acts td-stack">
        <Go kind="line" to={event.action.path} label={event.action.label} />
        <Go to={event.openPath} label={t('Открыть отклик')} />
      </div>
    </section>
  );
}

function interviewDay(at: string): string {
  return new Date(at).toLocaleDateString(interfaceLocale(), { day: 'numeric', month: 'long' });
}

function AfterFacts({
  waiting,
  next,
}: {
  readonly waiting: number;
  readonly next: TodayNextInterview | null;
}) {
  if (waiting === 0 && !next) return null;
  return (
    <p className="td-sub td-after-facts">
      {waiting > 0 ? (
        <span>
          {t(
            'Ещё {waiting, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} вас',
            { waiting },
          )}
        </span>
      ) : null}
      {next ? (
        <span>
          {t('Ближайшее интервью {day}, «{who}»', {
            day: interviewDay(next.at),
            who: next.company ?? next.title,
          })}
        </span>
      ) : null}
    </p>
  );
}

export function DebriefCard({
  data,
  next,
}: {
  readonly data: AfterInterview;
  readonly next: TodayNextInterview | null;
}) {
  const responseId = data.responseId;
  return (
    <section className="td-card td-calm">
      <b className="td-title">
        {data.employer
          ? t('Как прошло интервью с «{employer}»?', { employer: data.employer })
          : t('Как прошло интервью по «{role}»?', { role: data.role })}
      </b>
      <p className="td-sub">{t('Разберём ответы и подготовим письмо после встречи.')}</p>
      <div className="td-ways" role="group" aria-label={t('Как разобрать интервью')}>
        <Link className="td-way" to={buildNodePath('i04c', { responseId })}>
          <Icon name="upload" />
          {t('Загрузить запись')}
        </Link>
        <Link className="td-way" to={`${buildNodePath('i04', { responseId })}#own`}>
          <Icon name="chat" />
          {t('Своими словами')}
        </Link>
      </div>
      {isWindowsSystem() ? null : (
        <p className="td-app">
          <Link className="btn is-quiet" to={buildNodePath('i04b', { responseId })}>
            <Icon name="download" />
            {t('Записать в приложении')}
          </Link>
        </p>
      )}
      <AfterFacts waiting={data.waiting} next={next} />
    </section>
  );
}

export function OfferCard({ offer }: { readonly offer: OfferNotice }) {
  return (
    <CalmCard
      title={t('«{company}» прислала оффер', { company: offer.company })}
      text={t('Сравните условия с вашими ожиданиями и другими офферами.')}
    >
      <Go kind="line" to={offer.path} label={t('Открыть оффер')} />
    </CalmCard>
  );
}
