import { t } from '../../../../../shared/i18n/t';
import { useState, type ReactNode } from 'react';
import type { FootprintHiddenItem } from '../../../../../shared/footprintRisk';
import { Button, Link, StatusLine } from '../../kit';
import { buildNodePath } from '../../routes';
import { reviewCandidateFootprintFinding } from '../footprintApi';
import { dayMonth, findingsWord } from '../footprintModel';
import { reportFailure } from '../reportFailure';
import { checksStatus } from '../removalModel';
import { useRevokeConsent } from '../SummaryView';
import { announceFootprintChanged, type FootprintData } from '../useFootprint';
import { repeatIds, useStartSearch } from '../useStartSearch';
import { searchedBy } from './requestsModel';

function Entry({
  title,
  sub,
  tag,
  tone = '',
  children,
}: {
  readonly title: string;
  readonly sub: string | null;
  readonly tag: string | null;
  readonly tone?: string;
  readonly children?: ReactNode;
}) {
  return (
    <li>
      <div className="fp-w-entry">
        <b>{title}</b>
        {tag ? <span className={`tag ${tone}`}>{tag}</span> : null}
      </div>
      {sub ? <span className="s">{sub}</span> : null}
      {children}
    </li>
  );
}

/** g08b: скрытая находка — свёрнутой строкой с возвратом в сводку. */
function HiddenEntry({ item }: { readonly item: FootprintHiddenItem }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function restore() {
    setBusy(true);
    setFailed(false);
    try {
      await reviewCandidateFootprintFinding(item.findingId, 'unreviewed');
      announceFootprintChanged();
    } catch (reason) {
      reportFailure('restoreFinding', reason);
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <Entry title={item.title} sub={dayMonth(item.hiddenAt)} tag={t('скрыт')} tone="ok">
      <button
        className="row-act fp-w-restore"
        type="button"
        disabled={busy}
        aria-label={t('Вернуть {title}', { title: item.title })}
        onClick={() => void restore()}
      >
        {t('Вернуть')}
      </button>
      {failed ? <StatusLine state="err" text={t('Не удалось вернуть. Повторите.')} /> : null}
    </Entry>
  );
}

function Entries({ data }: { readonly data: FootprintData }) {
  const { items, checkedAt } = data.summary;
  const resolved = items.filter((item) => item.resolved).length;
  const { requests, lastCheck } = checksStatus(items);
  const checked = dayMonth(checkedAt);
  const since = dayMonth(data.consentGrantedAt);
  return (
    <ul className="fp-w-entries">
      {requests.map((request) => (
        <Entry
          key={request.id}
          title={request.title}
          sub={t('Жалоба отправлена {date}', { date: request.date })}
          tag={t('на рассмотрении')}
          tone="wn"
        />
      ))}
      {items
        .filter((item) => item.removal?.result === 'removed')
        .map((item) => (
          <Entry
            key={item.id}
            title={item.title}
            sub={dayMonth(item.removal?.checkedAt ?? null)}
            tag={t('удалено')}
            tone="ok"
          />
        ))}
      {(data.summary.hidden ?? []).map((item) => (
        <HiddenEntry key={item.findingId} item={item} />
      ))}
      {checked ? (
        <Entry
          title={t('Прошлая проверка')}
          sub={[t('{count}, разобрано {resolved}', { count: findingsWord(items.length), resolved }), lastCheck]
            .filter(Boolean)
            .join(' · ')}
          tag={checked}
          tone="miss"
        />
      ) : null}
      <Entry
        title={t('Ищем только с вашего согласия')}
        sub={searchedBy(data.plan, data.audit?.selectedQueryIds ?? [])}
        tag={since ? t('дано {since}', { since }) : null}
        tone="ok"
      />
    </ul>
  );
}

/** Фокус не теряется, когда кнопка под ним сменилась вопросом и обратно. */
const takeFocus = (button: HTMLButtonElement | null) => button?.focus();

interface RevokeAskProps {
  readonly consent: ReturnType<typeof useRevokeConsent>;
  readonly onKeep: () => void;
}

function RevokeAsk({ consent, onKeep }: RevokeAskProps) {
  return (
    <div className="fp-w-ask" role="group" aria-label={t('Отозвать согласие?')}>
      <p>
        <b>{t('Отозвать согласие?')}</b> {t('Проверки и находки удалятся.')}
      </p>
      {consent.error ? <StatusLine state="err" text={t('Не удалось отозвать. Повторите.')} /> : null}
      <div className="fp-w-acts">
        <Button variant="danger" busy={consent.busy} onClick={() => void consent.revoke()}>
          {t('Отозвать')}
        </Button>
        <button className="btn is-quiet" type="button" ref={takeFocus} onClick={onKeep}>
          {t('Оставить')}
        </button>
      </div>
    </div>
  );
}

/** «Проверки и запросы»: жалобы, прошлая проверка и согласие; «Отозвать» спрашивает на месте. */
export function RequestsCard({
  data,
  reload,
}: {
  readonly data: FootprintData;
  readonly reload: () => void;
}) {
  const repeat = useStartSearch(data, reload);
  const consent = useRevokeConsent(reload);
  // null — вопрос ещё не открывали: фокус при загрузке не трогаем.
  const [asking, setAsking] = useState<boolean | null>(null);
  return (
    <section className="fp-card" aria-labelledby="fp-w-req">
      <div className="fp-w-h">
        <h2 id="fp-w-req">{t('Проверки и запросы')}</h2>
      </div>
      <Entries data={data} />
      {repeat.error ? <StatusLine state="err" text={repeat.error} /> : null}
      {asking ? (
        <RevokeAsk consent={consent} onKeep={() => setAsking(false)} />
      ) : (
        <div className="fp-w-acts is-row">
          <Button busy={repeat.busy} onClick={() => void repeat.start(repeatIds(data))}>
            {t('Проверить снова')}
          </Button>
          <Link className="btn is-quiet" to={buildNodePath('p04')}>
            {t('Добавить опыт')}
          </Link>
          <button
            className="btn is-quiet is-danger-text"
            type="button"
            ref={asking === false ? takeFocus : undefined}
            onClick={() => setAsking(true)}
          >
            {t('Отозвать согласие')}
          </button>
        </div>
      )}
    </section>
  );
}
