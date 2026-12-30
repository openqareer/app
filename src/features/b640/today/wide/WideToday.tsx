import { t } from '../../../../../shared/i18n/t';
import { useMemo } from 'react';
import type { CandidateStatusToday } from '../../../../../shared/candidateStatus';
import { loadCampaign } from '../../career/careerApi';
import { useRestartOffered } from '../../shell/updateView';
import { useHintOpen } from '../../hints/hintOpen';
import { getStatus } from '../../profile/statusChoice';
import type { ResponseEvent } from '../responseEventsModel';
import type { AfterInterview } from '../afterInterviewModel';
import type { ApplicationView } from '../../../applications/applicationsApi';
import { withoutEvents } from '../todayModel';
import { useLoad, type Load } from '../useLoad';
import type { TodayDay } from '../useTodayDay';
import { useRoleSkip } from '../useRoleSkip';
import { ErrorCard, LoadingCard } from './cards';
import { LeadCard, NoTasksCard, TodoCard } from './DayCards';
import { DebriefCard, FailedCard, OfferCard } from './NoticeCards';
import { PromptCard } from './PromptCards';
import { SignalCard, StatusToast } from './StatusCards';
import { VacanciesBlock } from './VacanciesBlock';
import { loadWorkingDay, WorkingCards, type WorkingDay } from './WorkingCards';
import { DismissalLines, Hideable, useDismissals, type Dismissals } from './Hideable';
import { SilentLine } from './SilentLine';
import { FloatingInterviewToast } from '../InterviewToast';
import { shownInterviews } from '../interviewToastModel';
import {
  applicationCardKey,
  isCompanyReminder,
  queueCardKey,
  silentSummary,
} from './todayCardsModel';
import { manualRow, offerNotice, promptFor, wideLead, wideRow } from './wideModel';
import './today-wide.css';
import './today-wide-390.css';
import './today-hide.css';

export interface WideTodayProps {
  readonly status: CandidateStatusToday;
  readonly today: TodayDay;
  readonly items: readonly ApplicationView[] | null;
  /** Отклики ещё читаются: карточка прошедшего интервью может появиться. */
  readonly itemsLoading: boolean;
  readonly events: readonly ResponseEvent[];
  readonly debrief: AfterInterview | null;
  /** Статус или ответ на вопрос изменились: экран перечитывается. */
  readonly onChanged: () => void;
}

// Обёртка отличает «профессия не названа» от «ещё не читали» после смены статуса на месте.
const readTarget = (signal: AbortSignal) =>
  getStatus(signal).then((state) => ({ value: state.current.targetProfession ?? null }));
const readRoles = () => loadCampaign().then((campaign) => campaign.roles.value);
const skipRead = () => Promise.resolve(null);

function dataOf<T>(load: Load<T>): T | null {
  return load.state === 'ready' ? load.data : null;
}

/** Очередь без напоминаний компаниям (они в сводной строке) и без скрытых крестиком. */
function visibleDay(
  today: TodayDay,
  events: readonly ResponseEvent[],
  items: readonly ApplicationView[],
  dismissals: Dismissals,
) {
  const snapshot = today.snapshot!;
  const base = withoutEvents(snapshot, new Set(events.map((event) => event.id)));
  const queue = base.queue.filter(
    (item) => !isCompanyReminder(item) && !dismissals.hidden(queueCardKey(item, items)),
  );
  const removed = base.queue.length - queue.length;
  const queueTotal = base.queueTotal === undefined ? undefined : base.queueTotal - removed;
  return {
    ...today,
    snapshot: { ...base, queue, ...(queueTotal === undefined ? {} : { queueTotal }) },
  };
}

function Notices({
  props,
  dismissals,
}: {
  readonly props: WideTodayProps;
  readonly dismissals: Dismissals;
}) {
  const { events, debrief, today } = props;
  const items = props.items ?? [];
  const offer = offerNotice(items);
  const offerId = items.find((item) => item.stage === 'offer')?.id ?? '';
  return (
    <>
      {events
        .filter((event) => event.failed)
        .map((event) => (
          <Hideable key={event.id} cardKey={`failed:${event.id}`} dismissals={dismissals}>
            <FailedCard event={event} />
          </Hideable>
        ))}
      {debrief ? (
        <Hideable
          cardKey={applicationCardKey('debrief', debrief.responseId, items)}
          dismissals={dismissals}
        >
          <DebriefCard data={debrief} next={today.snapshot?.digest.nextInterview ?? null} />
        </Hideable>
      ) : null}
      {offer ? (
        <Hideable cardKey={applicationCardKey('offer', offerId, items)} dismissals={dismissals}>
          <OfferCard offer={offer} />
        </Hideable>
      ) : null}
    </>
  );
}

/** Главное дело, остальные дела и события откликов. */
function DayBlocks(props: WideTodayProps) {
  const { today, events, debrief } = props;
  const items = props.items ?? [];
  const hintOpen = useHintOpen();
  const restartOffered = useRestartOffered();
  const dismissals = useDismissals(today.snapshot?.todayDismissed);
  if (!today.snapshot) {
    return today.failed ? (
      <>
        <FloatingInterviewToast />
        <ErrorCard text={t('«Сегодня» не загрузилось.')} onRetry={() => void today.refresh()} />
      </>
    ) : (
      <LoadingCard label={t('Загружаем «Сегодня»')} />
    );
  }
  const day = visibleDay(today, events, items, dismissals);
  const [first, ...rest] = day.snapshot.queue;
  const summary = silentSummary(items, today.snapshot.queue);
  const rows = [...rest.map(wideRow), ...events.filter((event) => !event.failed).map(manualRow)];
  const noticed = Boolean(
    debrief || offerNotice(items) || summary || events.some((event) => event.failed),
  );
  return (
    <>
      {props.itemsLoading ? null : (
        <FloatingInterviewToast
          shown={shownInterviews({
            queue: today.snapshot.queue,
            debriefId: debrief?.responseId ?? null,
          })}
        />
      )}
      <DismissalLines dismissals={dismissals} />
      <Notices props={props} dismissals={dismissals} />
      {first ? (
        <Hideable cardKey={queueCardKey(first, items)} dismissals={dismissals}>
          <LeadCard lead={wideLead(first)} quiet={Boolean(debrief) || hintOpen || restartOffered} />
        </Hideable>
      ) : null}
      <SilentLine
        summary={summary}
        dismissals={dismissals}
        onChanged={() => void today.refresh()}
      />
      {!first && !noticed && rows.length === 0 ? <NoTasksCard /> : null}
      <TodoCard rows={rows} today={day} />
    </>
  );
}

/** Читаем только то, о чём спрашивает вопрос этого статуса. */
function usePrompt(status: CandidateStatusToday['status']) {
  const [skipped, skip] = useRoleSkip();
  const asksRoles = status === 'job_search' || status === 'choosing_role';
  const roles = useLoad(useMemo(() => (asksRoles ? readRoles : skipRead), [asksRoles]));
  const switching = status === 'changing_profession';
  const target = useLoad(useMemo(() => (switching ? readTarget : skipRead), [switching]));
  const employed = status === 'working';
  const working = useLoad(useMemo(() => (employed ? loadWorkingDay : skipRead), [employed]));
  const day: WorkingDay | null = dataOf(working);
  const waiting = [roles, target, working].some((read) => read.state === 'loading');
  const read = dataOf(target);
  const kind = promptFor({
    status,
    searchRoles: dataOf(roles),
    // Не прочиталась профессия — вопрос не задаём.
    targetProfession: read ? read.value : '—',
    hasPlan: day ? Boolean(day.workplace || day.goal) : null,
    skipped,
  });
  const plan = day && (day.workplace || day.goal) ? day : null;
  const retry = working.state === 'error' ? working.retry : null;
  return { kind, waiting, skip, plan, retry };
}

/** «Сегодня» на 1440 по макетам today.html (g07, w1–w4, g07z). */
export function WideToday(props: WideTodayProps) {
  const { status } = props;
  const { kind, waiting, skip, plan, retry } = usePrompt(status.status);
  if (waiting) return <LoadingCard label={t('Загружаем «Сегодня»')} />;
  if (retry) return <ErrorCard text={t('«Сегодня» не загрузилось.')} onRetry={retry} />;
  if (kind) {
    return (
      <>
        <FloatingInterviewToast />
        <PromptCard kind={kind} onSkip={skip} onDone={props.onChanged} />
      </>
    );
  }
  return (
    <>
      <StatusToast status={status} onChanged={props.onChanged} />
      <SignalCard statusTitle={status.title} />
      {plan ? <FloatingInterviewToast /> : null}
      {plan ? <WorkingCards day={plan} /> : <DayBlocks {...props} />}
      {plan ? null : <VacanciesBlock key={props.today.vacanciesRevision} />}
    </>
  );
}
