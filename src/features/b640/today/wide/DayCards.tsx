import { t } from '../../../../../shared/i18n/t';
import { pressSend } from '../../apply/applyIntent';
import { Button, Link } from '../../kit';
import { buildNodePath } from '../../routes';
import type { TodayDay } from '../useTodayDay';
import { CalmCard, ErrorCard, Go } from './cards';
import type { WideLead, WideRow } from './wideModel';

const PAGE = 20;

export function LeadCard({ lead, quiet }: { readonly lead: WideLead; readonly quiet: boolean }) {
  return (
    <section className="td-card td-next" aria-labelledby="td-next-t">
      <h2 id="td-next-t">{lead.title}</h2>
      {lead.text ? <p>{lead.text}</p> : null}
      <div className="td-acts">
        {quiet ? (
          <Link
            className="btn is-line is-lg"
            to={lead.path}
            onClick={() => pressSend({ label: lead.label }, lead.path)}
          >
            {lead.label}
          </Link>
        ) : (
          <Go kind="primary" to={lead.path} label={lead.label} />
        )}
      </div>
    </section>
  );
}

export function NoTasksCard() {
  return (
    <CalmCard
      title={t('На сегодня дел нет')}
      text={t('Напишем, как только появятся новые вакансии по вашим ролям.')}
    >
      <Go kind="line" to={buildNodePath('s07')} label={t('Смотреть вакансии')} />
    </CalmCard>
  );
}

/** `extra` — строки списка не из очереди дня (отклики на отправку): они тоже дела. */
function MoreLine({ today, extra }: { readonly today: TodayDay; readonly extra: number }) {
  const queued = today.snapshot?.queue.length ?? 0;
  const left = (today.snapshot?.queueTotal ?? 0) - queued;
  if (left <= 0) return null;
  const shown = queued + extra;
  const total = shown + left;
  return (
    <div className="td-more">
      <p className="td-sub">{t('Показано {shown} из {total} дел', { shown, total })}</p>
      <Button
        variant="default"
        busy={today.queueRemainderLoading}
        onClick={() => void today.loadQueueRemainder()}
      >
        {t('Показать ещё {count}', { count: Math.min(PAGE, left) })}
      </Button>
    </div>
  );
}

/** «Что ещё сделать сегодня»: остальные дела очереди и отклики, которые ждут отправки. */
export function TodoCard({
  rows,
  today,
}: {
  readonly rows: readonly WideRow[];
  readonly today: TodayDay;
}) {
  const queued = today.snapshot?.queue.length ?? 0;
  if (rows.length === 0 && (today.snapshot?.queueTotal ?? 0) <= queued) return null;
  // Первое дело очереди стоит главной карточкой, остальные строки списка — не из очереди.
  const extra = Math.max(rows.length - Math.max(queued - 1, 0), 0);
  return (
    <section className="td-card td-todo" aria-labelledby="td-todo-t">
      <div className="td-sec-h">
        <h2 id="td-todo-t">{t('Что ещё сделать сегодня')}</h2>
        <Go to={buildNodePath('o01')} label={t('Все отклики')} />
      </div>
      <ul>
        {rows.map((row) => (
          <li className="td-line" key={row.key}>
            <div>
              <b>{row.title}</b>
              {row.sub ? <span>{row.sub}</span> : null}
            </div>
            <Go to={row.path} label={row.label} />
          </li>
        ))}
      </ul>
      <MoreLine today={today} extra={extra} />
      {today.queueRemainderFailed ? (
        <ErrorCard
          text={t('Не удалось загрузить остальные дела.')}
          onRetry={() => void today.loadQueueRemainder()}
        />
      ) : null}
    </section>
  );
}
