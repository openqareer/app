import { Fragment, useEffect, useRef, useState } from 'react';
import { keepUnits } from '../kit/keepUnits';
import { Icon } from '../kit/Icon';
import { useIsMobile } from '../kit/useMediaQuery';
import { Link } from '../shell/Link';
import { resumeConversation, type ConsultantConversationSummary } from './consultantApi';
import { conversationTitle, dayLabel } from './model';
import { PackageCard } from './PackageCard';
import { usePackageDecisions } from './packageDraftSync';
import { draftOf, placePackages } from './packageModel';
import { ErrorRow, Message } from './parts';
import { useHistory } from './useHistory';
import { usePastCardInView, usePastConversation } from './usePastConversation';
import { t } from '../../../../shared/i18n/t';

export interface HistoryViewProps {
  /** Адрес прошлого разговора по его номеру. */
  readonly conversationPath: (id: string) => string;
  readonly onOpen: (id: string) => void;
  /** «Начать» в пустом списке: новый разговор. */
  readonly onStart: () => void;
  /** Список прочитан пустым (K5b) или нет: шапка убирает «Новый разговор». */
  readonly onEmpty: (empty: boolean) => void;
}

interface RowsProps {
  readonly items: readonly ConsultantConversationSummary[];
  readonly pathOf: (id: string) => string;
  readonly onOpen: (id: string) => void;
}

function Rows({ items, pathOf, onOpen }: RowsProps) {
  const mobile = useIsMobile();
  return (
    <ul className="hist hist2" aria-label={t('Разговоры, последние сверху')}>
      {items.map((item) => (
        <li key={item.id}>
          <Link
            className="hist-t hist-row"
            to={pathOf(item.id)}
            onClick={(event) => {
              event.preventDefault();
              onOpen(item.id);
            }}
          >
            <span className="hist-tt">{conversationTitle(item)}</span>
            <span className="hist-open" aria-hidden="true">
              <span className="hist-open-l">{t('Открыть')}</span>
              <Icon name={mobile ? 'right' : 'arrow'} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Empty({ onStart }: { readonly onStart: () => void }) {
  return (
    <div className="vl-empty" role="status">
      <p className="vl-empty-t">{t('Разговоров пока нет')}</p>
      <div className="actions">
        <button className="btn is-primary" type="button" onClick={onStart}>
          <Icon name="chat" />
          {t('Начать')}
        </button>
      </div>
    </div>
  );
}

/** «Все разговоры» (K5, пусто — K5b): темы одной строкой, последние сверху, по 20. */
export function HistoryView({ conversationPath, onOpen, onStart, onEmpty }: HistoryViewProps) {
  const { items, nextCursor, status, loadMore, retry } = useHistory();
  const loadingMore = status === 'more';
  const empty = status === 'ready' && items.length === 0;
  useEffect(() => {
    onEmpty(empty);
  }, [empty, onEmpty]);
  return (
    <div className="chat" aria-live="polite" aria-busy={status === 'loading'}>
      {items.length > 0 ? <Rows items={items} pathOf={conversationPath} onOpen={onOpen} /> : null}
      {status === 'failed' ? (
        <ErrorRow text={t('Разговоры не загрузились')} onRetry={retry} />
      ) : null}
      {nextCursor && status !== 'failed' ? (
        <div className="vl-foot">
          <button
            className="btn"
            type="button"
            disabled={loadingMore}
            aria-busy={loadingMore || undefined}
            onClick={loadMore}
          >
            {t('Показать ещё')}
          </button>
        </div>
      ) : null}
      {status === 'ready' && items.length === 0 ? <Empty onStart={onStart} /> : null}
    </div>
  );
}

export interface ConversationViewProps {
  readonly id: string;
  /** Разговор снова открыт: панель переходит к нему. */
  readonly onContinued: () => void;
  /** Разговор прочитан: на 390 его тема стоит в шапке. */
  readonly onTitle?: (title: string) => void;
}

interface ContinueProps extends Pick<ConversationViewProps, 'id' | 'onContinued'> {
  /** Главная кнопка уже есть: «Внести в профиль» в нерешённой карточке. */
  readonly second: boolean;
}

/** «Продолжить разговор»: ожидание и ошибка на месте кнопки. */
function Continue({ id, second, onContinued }: ContinueProps) {
  const mobile = useIsMobile();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function start() {
    setBusy(true);
    setFailed(false);
    try {
      await resumeConversation(id);
      onContinued();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }
  return (
    <div className={second ? 'vl-foot conv-foot is-second' : 'vl-foot conv-foot'}>
      {failed ? (
        <ErrorRow
          text={t('Разговор не продолжился')}
          onRetry={mobile ? () => void start() : undefined}
        />
      ) : null}
      <button
        className={mobile && !second ? 'btn is-write' : 'btn'}
        type="button"
        disabled={busy}
        aria-busy={busy || undefined}
        onClick={() => void start()}
      >
        {t('Продолжить разговор')}
      </button>
    </div>
  );
}

/** Прошлый разговор из списка: лента с датой, карточки правок и «Продолжить разговор». */
export function ConversationView({ id, onContinued, onTitle }: ConversationViewProps) {
  const { status, detail, retry, packages, decidePackage } = usePastConversation(id);
  const { decisions, change } = usePackageDecisions(packages);
  const chat = useRef<HTMLDivElement>(null);
  usePastCardInView(chat, packages);
  const title = detail ? conversationTitle(detail) : null;
  useEffect(() => {
    if (title) onTitle?.(title);
  }, [title, onTitle]);
  const day = detail ? dayLabel(detail.lastMessageAt) : null;
  const { after, questions } = placePackages(detail?.messages ?? [], packages);
  const undecided = packages.some((item) => item.status === 'proposed' && item.lines.length > 0);
  return (
    <>
      <div className="chat" aria-live="polite" aria-busy={status === 'loading'} ref={chat}>
        {status === 'failed' ? (
          <ErrorRow text={t('Разговор не загрузился')} onRetry={retry} />
        ) : null}
        {day ? <span className="day">{day}</span> : null}
        {detail?.messages.map((message) => {
          const pack = after.get(message.id);
          const question = questions.get(message.id);
          return (
            <Fragment key={message.id}>
              <Message message={message} extra={question ? <p>{keepUnits(question)}</p> : null} />
              {pack ? (
                <PackageCard
                  key={pack.id}
                  item={pack}
                  onAct={decidePackage}
                  draft={draftOf(pack, decisions)}
                  onDraft={(draft) => change(pack, draft)}
                />
              ) : null}
            </Fragment>
          );
        })}
      </div>
      {detail ? <Continue id={id} second={undecided} onContinued={onContinued} /> : null}
    </>
  );
}
