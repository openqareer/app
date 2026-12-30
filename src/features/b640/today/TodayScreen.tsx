import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type { CandidateStatusToday, TodayStatusModule } from '../../../../shared/candidateStatus';
import { useTodayDay, type TodayDay } from './useTodayDay';
import type { B640Node } from '../routes';
import { BlockError, BlockSkeleton, LeadQuietContext } from './parts';
import { useManualQueue } from '../responses/data/manualQueue';
import { useClosedUnsent } from '../responses/data/closedVacancies';
import { useResponseMarks } from '../responses/data/responseSummaryApi';
import { responseEvents, type ResponseEvent } from './responseEventsModel';
import { ResponseEventsBlock } from './ResponseEventsBlock';
import { NextMeetingModule, OnboardingPlanModule, RecordResultModule } from './workingModules';
import { AfterInterviewBlock } from './AfterInterviewBlock';
import { afterInterview, type AfterInterview } from './afterInterviewModel';
import { buildResponseRow } from '../responses/model/responseRow';
import { ProfessionFitModule, RoleOptionsModule, VacanciesModule } from './roleModules';
import {
  ApplicationsModule,
  MoreActionsModule,
  NextActionModule,
  ProfileQuestionModule,
} from './searchModules';
import { listApplicationsPool, type ApplicationView } from '../../applications/applicationsApi';
import { funnelLine } from './funnelLineModel';
import { getStatusToday } from './statusApi';
import { StatusSignalBlock } from './StatusSignalBlock';
import { UpdatePlate } from '../shell/UpdatePlate';
import { useRestartOffered } from '../shell/updateView';
import { StatusStrip } from './StatusStrip';
import { FloatingInterviewToast } from './InterviewToast';
import { shownInterviews } from './interviewToastModel';
import { moduleLayout, withoutEvents } from './todayModel';
import { useLoad, type Load } from './useLoad';
import { useRoleSkip } from './useRoleSkip';
import { StartScreen } from './StartScreen';
import { useWideList } from '../vacancies/list/useWideList';
import { usePhone } from './usePhone';
import { WideToday } from './wide/WideToday';
import { ErrorCard, LoadingCard } from './wide/cards';
import { readStartSkipped, rememberStartSkipped, startFlowAtEntry } from './startModel';

function weeklyTitle(today: TodayDay, fallback: string): string {
  const count = today.snapshot?.digest.newVacancies ?? 0;
  return count > 0
    ? t(
        '{count, plural, one {# новая вакансия} few {# новые вакансии} many {# новых вакансий} other {# новые вакансии}}',
        { count },
      )
    : fallback;
}

interface ModuleProps {
  readonly module: TodayStatusModule;
  readonly status: CandidateStatusToday;
  readonly today: TodayDay;
  /** Первый модуль левой колонки: у него главная кнопка экрана. */
  readonly lead: boolean;
  readonly onSkipRole: () => void;
}

function TodayModule({ module, status, today, lead, onSkipRole }: ModuleProps) {
  switch (module.key) {
    case 'next_action':
      return <NextActionModule today={today} lead={lead} />;
    case 'applications_summary':
      return status.status === 'job_search' ? (
        <MoreActionsModule today={today} />
      ) : (
        <ApplicationsModule today={today} />
      );
    case 'profile_question':
      return <ProfileQuestionModule title={module.title} />;
    case 'weekly_vacancies':
      return (
        <VacanciesModule
          key={today.vacanciesRevision}
          title={weeklyTitle(today, module.title)}
          lead={lead}
        />
      );
    case 'role_vacancies':
      return <VacanciesModule key={today.vacanciesRevision} title={module.title} lead={lead} />;
    case 'role_options':
      return <RoleOptionsModule title={module.title} onSkip={onSkipRole} />;
    case 'profession_fit':
      return <ProfessionFitModule title={module.title} />;
    case 'onboarding_plan':
      return <OnboardingPlanModule title={module.title} />;
    case 'next_meeting':
      return <NextMeetingModule title={module.title} />;
    case 'record_result':
      return <RecordResultModule title={module.title} />;
    default:
      return null;
  }
}

async function loadApplications(signal: AbortSignal): Promise<readonly ApplicationView[]> {
  return (await listApplicationsPool({}, signal)).items;
}

/** Макет s03b: прошедшее интервью без разбора. */
function useApplicationsToday() {
  const applications = useLoad(loadApplications);
  const items = applications.state === 'ready' ? applications.data : null;
  const manual = useManualQueue();
  const { outdatedResumes } = useResponseMarks();
  const closed = useClosedUnsent(items);
  const now = new Date();
  return {
    items,
    itemsLoading: applications.state === 'loading',
    events: items ? responseEvents(items, now, manual, closed, outdatedResumes) : [],
    debrief: items ? afterInterview(items, now, (item) => buildResponseRow(item, now)) : null,
  };
}

interface TodayBodyProps {
  readonly status: CandidateStatusToday;
  readonly today: TodayDay;
  readonly revertedTitle: string | null;
  readonly onReverted: (title: string) => void;
}

function skipRoleOptions(
  modules: readonly TodayStatusModule[],
  skipped: boolean,
): readonly TodayStatusModule[] {
  return skipped ? modules.filter((module) => module.key !== 'role_options') : modules;
}

function dayWithoutEvents(today: TodayDay, events: readonly ResponseEvent[]): TodayDay {
  if (!today.snapshot) return today;
  const shown = new Set(events.map((event) => event.id));
  return { ...today, snapshot: withoutEvents(today.snapshot, shown) };
}

/** Напоминание об интервью, когда на экране нет карточки о нём. */
function BodyToast({
  status,
  today: { snapshot, failed },
  debrief,
}: {
  readonly status: CandidateStatusToday;
  readonly today: TodayDay;
  readonly debrief: AfterInterview | null;
}) {
  if (!snapshot && !failed) return null;
  const queueShown = status.modules.some((module) => module.key === 'next_action');
  const queue = queueShown ? (snapshot?.queue ?? []) : [];
  const shown = shownInterviews({ queue, debriefId: debrief?.responseId ?? null });
  return <FloatingInterviewToast shown={shown} />;
}

function TodayBody({ status, today, revertedTitle, onReverted }: TodayBodyProps) {
  const [roleSkipped, skipRole] = useRoleSkip();
  const restartOffered = useRestartOffered();
  const layout = moduleLayout(status.status, skipRoleOptions(status.modules, roleSkipped));
  const { items, itemsLoading, events, debrief } = useApplicationsToday();
  const day = dayWithoutEvents(today, events);
  const funnel = items ? funnelLine(items, status.since) : null;
  // s04: при «Присматриваюсь» вопрос над колонками, иначе — справа (s05b); сбой откликов прячет строку пути.
  const wideSignal = status.status === 'looking' || layout.side.length === 0;
  const [signalShown, setSignalShown] = useState(false);
  const questionOnTop = wideSignal && signalShown;
  const signal = (
    <StatusSignalBlock statusTitle={status.title} wide={wideSignal} onShown={setSignalShown} />
  );
  const modules = (list: readonly TodayStatusModule[], withLead: boolean) =>
    list.map((module, index) => (
      <TodayModule
        key={module.key}
        module={module}
        status={status}
        today={day}
        lead={withLead && index === 0}
        onSkipRole={skipRole}
      />
    ));
  return (
    <LeadQuietContext.Provider value={events.length > 0 || questionOnTop || restartOffered}>
      {itemsLoading ? null : <BodyToast status={status} today={today} debrief={debrief} />}
      <StatusStrip
        status={status}
        revertedTitle={revertedTitle}
        onReverted={onReverted}
        funnel={funnel}
        withoutRow={questionOnTop}
      />
      {wideSignal ? signal : null}
      <div className="col">
        {/* Макет s05b: события откликов первыми в левой колонке; нет событий — блока нет. */}
        <ResponseEventsBlock events={events} />
        {debrief && <AfterInterviewBlock data={debrief} />}
        {modules(layout.main, debrief === null)}
      </div>
      {layout.side.length > 0 ? (
        <div className="col">
          {wideSignal ? null : signal}
          {modules(layout.side, false)}
        </div>
      ) : null}
    </LeadQuietContext.Provider>
  );
}

function useStartFlow(status: ReturnType<typeof useLoad<CandidateStatusToday>>) {
  const [startFlow, setStartFlow] = useState<boolean | null>(null);
  const flowOn =
    startFlow ??
    (status.state === 'ready' && startFlowAtEntry(status.data.chosen, readStartSkipped()));
  return { flowOn, setStartFlow };
}

/** От 1100 px и на телефоне — состав макета B813 v2; между ними — модули по статусу. */
function WideBody({
  status,
  today,
  onChanged,
}: {
  readonly status: CandidateStatusToday;
  readonly today: TodayDay;
  readonly onChanged: () => void;
}) {
  const applications = useApplicationsToday();
  return <WideToday status={status} today={today} onChanged={onChanged} {...applications} />;
}

function pageClass(wide: boolean, twoColumns: boolean): string {
  if (wide) return 'page td-page';
  return twoColumns ? 'page two' : 'page one';
}

/** Чтение статуса в составе v2: загрузка и ошибка карточками макета. */
function WideRead({ status }: { readonly status: Load<CandidateStatusToday> }) {
  if (status.state === 'loading') return <LoadingCard label={t('Загружаем «Сегодня»')} />;
  if (status.state !== 'error') return null;
  return <ErrorCard text={t('«Сегодня» не загрузилось.')} onRetry={status.retry} />;
}

/** То же от 768 до 1099 px. */
function NarrowRead({ status }: { readonly status: Load<CandidateStatusToday> }) {
  if (status.state === 'ready') return null;
  return (
    <div className="col">
      {status.state === 'loading' ? (
        <BlockSkeleton label={t('Загружаем «Сегодня»')} rows={3} />
      ) : (
        <BlockError text={t('Не удалось загрузить «Сегодня».')} onRetry={status.retry} />
      )}
    </div>
  );
}

/** s03 «Сегодня»: модули по выбранному статусу кандидата (B650, B665). */
export function TodayScreen({ node }: { readonly node: B640Node }) {
  const status = useLoad(getStatusToday);
  const [revertedTitle, setRevertedTitle] = useState<string | null>(null);
  const today = useTodayDay();
  const { flowOn, setStartFlow } = useStartFlow(status);
  // Состав макета v2: от 1100 px и на телефоне (макеты B821); между ними — модули по статусу.
  const desktop = useWideList();
  const phone = usePhone();
  const wide = desktop || phone;
  const twoColumns =
    status.state === 'ready' &&
    !flowOn &&
    moduleLayout(status.data.status, status.data.modules).side.length > 0;
  return (
    <div
      className={pageClass(wide, twoColumns)}
      data-b640-node={node.code}
      data-b640-section={node.section}
    >
      <UpdatePlate />
      {wide ? <WideRead status={status} /> : <NarrowRead status={status} />}
      {status.state === 'error' || flowOn ? <FloatingInterviewToast /> : null}
      {status.state === 'ready' && flowOn ? (
        <StartScreen
          onGoalSaved={() => setStartFlow(true)}
          onFinish={() => {
            rememberStartSkipped();
            setStartFlow(false);
            status.retry();
          }}
        />
      ) : null}
      {status.state === 'ready' && !flowOn && wide ? (
        <WideBody status={status.data} today={today} onChanged={status.retry} />
      ) : null}
      {status.state === 'ready' && !flowOn && !wide ? (
        <TodayBody
          status={status.data}
          today={today}
          revertedTitle={revertedTitle}
          onReverted={(title) => {
            setRevertedTitle(title);
            status.retry();
          }}
        />
      ) : null}
    </div>
  );
}
