import { t } from '../../../../shared/i18n/t';
import { Icon, Link } from '../kit';
import { InterviewActions } from '../responses/InterviewActions';
import { buildNodePath } from '../routes';
import type { AfterInterview } from './afterInterviewModel';

/** s03b: после интервью главное — разобрать его; ниже — сколько откликов ещё ждут. */
export function AfterInterviewBlock({ data }: { readonly data: AfterInterview }) {
  return (
    <>
      <section className="lead" aria-labelledby="today-debrief">
        <h2 className="lead-title" id="today-debrief">
          {data.employer
            ? t('Как прошло интервью с {employer}?', { employer: data.employer })
            : t('Как прошло интервью по «{role}»?', { role: data.role })}
        </h2>
        <p className="lead-sub">
          {t('{who} · интервью {when}', { who: data.employer ?? data.role, when: data.when })}
        </p>
        <div className="actions">
          <InterviewActions
            responseId={data.responseId}
            ahead={false}
            archive={undefined}
            disabled={false}
            onArchive={() => undefined}
          />
        </div>
      </section>
      {data.waiting > 0 ? (
        <section className="mod" aria-labelledby="today-waiting">
          <h3 className="mod-title" id="today-waiting">
            {t(
              'Ещё {waiting, plural, one {# отклик ждёт} few {# отклика ждут} many {# откликов ждут} other {# отклика ждут}} вас',
              { waiting: data.waiting },
            )}
          </h3>
          {data.nearest ? (
            <p className="mod-text">{t('Ближайшее: {nearest}.', { nearest: data.nearest })}</p>
          ) : null}
          <div className="actions">
            <Link className="row-act" to={buildNodePath('o01')}>
              {t('Открыть «Отклики»')}
              <Icon name="right" />
            </Link>
          </div>
        </section>
      ) : null}
    </>
  );
}
