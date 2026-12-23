import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { CandidateMemory, CoachTurnStage, CoachTurnSubject } from '../../coach/coachApi';
import { useTariffQuotas } from '../../tariffs/useTariffQuotas';
import { rich } from '../../i18n/rich';
import { Composer } from '../kit/Composer';
import { Icon } from '../kit/Icon';
import { Link } from '../shell/Link';
import { keepUnits } from '../kit/keepUnits';
import { FactCard } from './FactCard';
import { PackageCard } from './PackageCard';
import {
  draftOf,
  placePackages,
  withDraft,
  type PackageDecisions,
  type PackageDraft,
} from './packageModel';
import {
  dayMarks,
  factsByMessage,
  limitOf,
  lowDialogsLabel,
  pendingLabel,
  proposedFacts,
  type ConsultantLimit,
} from './model';
import { ErrorRow, Message, Reply } from './parts';
import { FactCorrectionList } from './FactCorrectionList';
import { ResumeEditCard, type EditSource } from './ResumeEditCard';
import type { ConsultantReplyExtras } from './replyModel';
import { ReplyExtras } from './ReplyExtras';
import { useDialog, type DialogState, type FactDecision } from './useDialog';
import { useVoiceInput } from '../voice/useVoiceInput';
import type { ProfilePackageView } from '../../../../shared/profilePackage';
import { t } from '../../../../shared/i18n/t';

/** Над готовым пакетом видны последние строки ответа. */
const PACKAGE_HEADROOM = 72;

export interface DialogViewProps {
  readonly stage: CoachTurnStage;
  /** B746: объект открытого экрана (отклик, вакансия); вопросы уходят с ним. */
  readonly subject?: CoachTurnSubject;
  /** Факт, из которого готовая правка резюме (K6). */
  readonly resumeFactId?: string;
  readonly resumeReason?: string;
  /** Записи на проверку открываются в этой же панели. */
  readonly reviewPath: string;
  readonly onReview: () => void;
  readonly tariffsPath: string;
  /** «Начать новый» в состоянии «диалог заполнен». */
  readonly onStartNew?: () => void;
  /** B786: закрытие прошлого разговора, после которого лента читается и вопросы уходят. */
  readonly opening?: Promise<void>;
}

interface PendingBannerProps {
  readonly count: number;
  readonly to: string;
  readonly onOpen: () => void;
}

/** Полоса «N записей ждут проверки»: ведёт к записям, где по каждой можно решить. */
export function PendingBanner({ count, to, onOpen }: PendingBannerProps) {
  return (
    <div className="ptop">
      <Link
        className="pend"
        to={to}
        onClick={(event) => {
          event.preventDefault();
          onOpen();
        }}
      >
        <Icon name="checkc" />
        <span>
          <b>{pendingLabel(count)}</b>
        </span>
        <Icon name="arrow" className="ico end" />
      </Link>
    </div>
  );
}

/** B786: правка K6 под ответом на просьбу кандидата поправить резюме. */
function AskedResumeEdit({
  extra,
  dialog,
}: {
  extra?: ConsultantReplyExtras;
  dialog: DialogState;
}) {
  const source: EditSource | null = extra?.resumeFactId
    ? { kind: 'fact', factId: extra.resumeFactId }
    : extra?.resumeRewordPlace
      ? { kind: 'reword', experienceId: extra.resumeRewordPlace }
      : null;
  if (!source) return null;
  return (
    <ResumeEditCard
      key={JSON.stringify(source)}
      source={source}
      memory={dialog.memory}
      messages={dialog.messages}
    />
  );
}

/** Последний пакет: готовый открыт с начала карточки, остальные состояния — с конца ленты. */
function usePackageInView(
  chat: RefObject<HTMLDivElement | null>,
  { messages, packages }: DialogState,
): void {
  const told = messages.filter(({ role }) => role === 'user').at(-1)?.id;
  const last = packages.find(({ messageId }) => messageId === told);
  const [id, status] = [last?.id, last?.status];
  useEffect(() => {
    const node = chat.current;
    if (!node || !id) return;
    const card = [...node.querySelectorAll('.pk[data-pack]')].at(-1);
    if (status !== 'proposed' || !card) node.scrollTop = node.scrollHeight;
    else {
      const above = card.getBoundingClientRect().top - node.getBoundingClientRect().top;
      node.scrollTop += above - PACKAGE_HEADROOM;
    }
  }, [chat, id, status]);
}

interface FeedProps {
  readonly dialog: DialogState;
  readonly placed: ReadonlyMap<string, readonly CandidateMemory[]>;
  readonly onDecide: (id: string, decision: FactDecision) => Promise<void>;
  readonly resumeFactId?: string;
  readonly resumeReason?: string;
}

interface FeedItemProps extends Omit<FeedProps, 'resumeReason'> {
  readonly message: DialogState['messages'][number];
  readonly day?: string;
  readonly pack?: ProfilePackageView;
  readonly decisions: PackageDecisions;
  readonly onDraft: (pack: ProfilePackageView, draft: PackageDraft) => void;
  /** Вопрос о сроке из пакета: строка этого же ответа. */
  readonly question?: string;
}

/** Реплика и всё, что стоит под ней: пакет правок, карточки фактов, правка резюме. */
function FeedItem({ message, day, pack, decisions, onDraft, question, ...feed }: FeedItemProps) {
  const { dialog, placed, onDecide, resumeFactId } = feed;
  const extra = dialog.replies.find((item) => item.messageId === message.id);
  return (
    <>
      {day ? <span className="day">{day}</span> : null}
      <Message
        message={message}
        extra={
          <>
            {question ? <p>{keepUnits(question)}</p> : null}
            {extra ? <ReplyExtras extras={extra} memory={dialog.memory} /> : null}
          </>
        }
      />
      {extra?.corrections?.length ? <FactCorrectionList proposals={extra.corrections} /> : null}
      {pack ? (
        <PackageCard
          key={pack.id}
          item={pack}
          onAct={dialog.decidePackage}
          draft={draftOf(pack, decisions)}
          onDraft={(draft) => onDraft(pack, draft)}
        />
      ) : null}
      {placed.get(message.id)?.map((fact) => (
        <FactCard key={fact.id} fact={fact} onDecide={onDecide} />
      ))}
      {resumeFactId ? null : <AskedResumeEdit extra={extra} dialog={dialog} />}
    </>
  );
}

function Feed({ resumeReason, ...feed }: FeedProps) {
  const { dialog, resumeFactId } = feed;
  const days = useMemo(() => dayMarks(dialog.messages), [dialog.messages]);
  const { after, questions } = useMemo(
    () => placePackages(dialog.messages, dialog.packages),
    [dialog.messages, dialog.packages],
  );
  // Решения живут дольше карточки: новый рассказ собирает её заново вместе с прежней.
  const [decisions, setDecisions] = useState<PackageDecisions>(new Map());
  const chat = useRef<HTMLDivElement>(null);
  const lastId = dialog.messages[dialog.messages.length - 1]?.id;
  useEffect(() => {
    const node = chat.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lastId, dialog.reply, dialog.sendFailed]);
  usePackageInView(chat, dialog);
  return (
    <div className="chat" aria-live="polite" aria-busy={dialog.loading} ref={chat}>
      {dialog.loadFailed ? (
        <ErrorRow text={t('Разговор не загрузился')} onRetry={dialog.reload} />
      ) : null}
      {dialog.messages.map((message) => (
        <FeedItem
          key={message.id}
          {...feed}
          message={message}
          day={days.get(message.id)}
          pack={after.get(message.id)}
          decisions={decisions}
          onDraft={(pack, draft) => setDecisions((current) => withDraft(pack, draft, current))}
          question={questions.get(message.id)}
        />
      ))}
      {resumeFactId ? (
        <ResumeEditCard
          source={{ kind: 'fact', factId: resumeFactId }}
          reason={resumeReason}
          memory={dialog.memory}
          messages={dialog.messages}
        />
      ) : null}
      {dialog.reply !== null ? <Reply text={dialog.reply} /> : null}
      {dialog.sendFailed ? <ErrorRow text={t('Ответ не пришёл')} onRetry={dialog.retry} /> : null}
    </div>
  );
}

/** Строка под открытым полем: диалогов осталось мало (B841). */
function LowLine({ limit, tariffsPath }: { limit: ConsultantLimit; tariffsPath: string }) {
  return (
    <>
      <span className="cmp-line-t">
        {lowDialogsLabel(limit.left ?? 0)}
        {limit.resetLabel ? (
          <>
            {' '}
            <span className="cmp-line-d">
              {rich(t('до <num>{date}</num>', { date: limit.resetLabel }), {
                num: (text) => <span className="num">{text}</span>,
              })}
            </span>
          </>
        ) : null}
      </span>
      <Link className="cmp-line-a" to={tariffsPath}>
        {t('Тарифы')}
      </Link>
    </>
  );
}

/** Строка закрытого ввода (K3): причина, дата новых сообщений и путь к тарифам. */
function LimitLine({
  limit,
  tariffsPath,
  onStartNew,
}: {
  limit: ConsultantLimit;
  tariffsPath: string;
  onStartNew?: () => void;
}) {
  if (limit.kind === 'dialog_full') {
    return (
      <>
        <span className="cmp-line-t">{t('Диалог заполнен')}</span>
        {onStartNew ? (
          <button type="button" className="btn is-primary cmp-line-a" onClick={onStartNew}>
            {t('Начать новый')}
          </button>
        ) : null}
      </>
    );
  }
  return (
    <>
      <span className="cmp-line-t">
        {t('Лимит диалогов исчерпан')}
        {limit.resetLabel ? (
          <>
            {' · '}
            <span className="cmp-line-d">
              {rich(t('обновится <num>{date}</num>', { date: limit.resetLabel }), {
                num: (text) => <span className="num">{text}</span>,
              })}
            </span>
          </>
        ) : null}
      </span>
      {limit.upgradePlan ? (
        <Link className="btn is-primary cmp-line-a" to={tariffsPath}>
          {t('Перейти на {plan}', { plan: limit.upgradePlan })}
        </Link>
      ) : null}
    </>
  );
}

interface AskProps {
  readonly onSubmit: (text: string) => void;
  /** Ответ ещё пишется или не пришёл: новая отправка ждёт, набранное остаётся в поле. */
  readonly busy: boolean;
  readonly limit: ConsultantLimit | null;
  readonly tariffsPath: string;
  readonly onStartNew?: () => void;
}

/** Ввод вопроса: текст или диктовка (K1b), предел диалогов (K3). */
function Ask({ onSubmit, busy, limit, tariffsPath, onStartNew }: AskProps) {
  const [text, setText] = useState('');
  const dictation = useVoiceInput(setText);
  const low = limit?.kind === 'low';
  return (
    <Composer
      label={t('Ваш вопрос ИИ-консультанту')}
      placeholder={t('Спросите своими словами')}
      onSubmit={onSubmit}
      busy={busy}
      text={text}
      onText={setText}
      dictation={dictation}
      closed={
        limit && !low ? (
          <LimitLine limit={limit} tariffsPath={tariffsPath} onStartNew={onStartNew} />
        ) : null
      }
      note={limit && low ? <LowLine limit={limit} tariffsPath={tariffsPath} /> : null}
    />
  );
}

/** Записи, которые ждут решения кандидата. */
function usePendingFacts({ memory, packages }: DialogState): CandidateMemory[] {
  // Рассказ с пакетом решается пакетом: отдельных карточек фактов и счёта «ждут проверки» нет.
  return useMemo(() => {
    const packed = new Set(packages.flatMap((item) => [item.messageId, ...item.messageIds]));
    return proposedFacts(memory).filter(
      (item) => !item.sourceMessageIds.some((id) => packed.has(id)),
    );
  }, [memory, packages]);
}

/** Разговор по теме раздела (макеты K1, K1b, K3, K7 и состояния K2, K3b, K4). */
export function DialogView({
  stage,
  subject,
  resumeFactId,
  resumeReason,
  reviewPath,
  onReview,
  tariffsPath,
  onStartNew,
  opening,
}: DialogViewProps) {
  const dialog = useDialog(stage, subject, opening);
  const quotas = useTariffQuotas(dialog.turnCount);
  const limit = limitOf(quotas, dialog.refused, dialog.messages.length > 0);
  // Записи, по которым решение принято здесь: их итог остаётся в ленте.
  const [decided, setDecided] = useState<readonly string[]>([]);
  const pending = usePendingFacts(dialog);
  const placed = useMemo(() => {
    const shown = dialog.memory.filter(
      (item) => pending.includes(item) || decided.includes(item.id),
    );
    return factsByMessage(dialog.messages, shown);
  }, [dialog.memory, dialog.messages, pending, decided]);

  async function decide(id: string, decision: FactDecision) {
    await dialog.decideFact(id, decision);
    if (decision.action !== 'delete') setDecided((current) => [...current, id]);
  }

  return (
    <>
      {pending.length > 0 ? (
        <PendingBanner count={pending.length} to={reviewPath} onOpen={onReview} />
      ) : null}
      <Feed
        dialog={dialog}
        placed={placed}
        onDecide={decide}
        resumeFactId={resumeFactId}
        resumeReason={resumeReason}
      />
      <Ask
        onSubmit={dialog.send}
        busy={dialog.reply !== null || dialog.sendFailed}
        limit={limit}
        tariffsPath={tariffsPath}
        onStartNew={onStartNew}
      />
    </>
  );
}
