import { t } from '../../../../../shared/i18n/t';
import { useState, type FormEvent } from 'react';
import type { CareerDiaryAdaptationView } from '../../../../../shared/careerDiaryCards';
import type { CareerDiaryWorkplace } from '../../../../../shared/careerDiary';
import { addResultLine, getAdaptation, getOverview } from '../../adaptation/adaptationApi';
import { dayLabel } from '../../adaptation/adaptationModel';
import { listGoalCards } from '../../diary/diaryApi';
import { StatusLine } from '../../kit';
import { buildNodePath } from '../../routes';
import { meetingWhen, nextMeeting } from '../workingModel';
import { Go } from './cards';

const PLAN_DAYS = 90;

export interface WorkingDay {
  readonly workplace: CareerDiaryWorkplace | null;
  readonly view: CareerDiaryAdaptationView | null;
  readonly goal: string | null;
}

/** Основное место работы, его план и первая цель дневника. */
export async function loadWorkingDay(): Promise<WorkingDay> {
  const [overview, goals] = await Promise.all([getOverview(), listGoalCards()]);
  const workplace = overview.primaryWorkplace ?? null;
  return {
    workplace,
    view: workplace ? await getAdaptation(workplace.id) : null,
    goal: goals.items[0]?.title ?? null,
  };
}

function PlanCard({ day }: { readonly day: WorkingDay }) {
  const { workplace, view, goal } = day;
  const inPlan = view && view.dayNumber >= 1 && view.dayNumber <= PLAN_DAYS;
  if (!workplace && !goal) return null;
  const subject = goal ? t('План к цели «{goal}»', { goal }) : (workplace?.company ?? '');
  return (
    <section className="td-card">
      <div className="td-entry">
        <p>
          <b>
            {inPlan
              ? t('День {day} из {total}', { day: view.dayNumber, total: PLAN_DAYS })
              : t('План на первые 90 дней')}
          </b>
          {workplace
            ? t('{subject}, с {day}', { subject, day: dayLabel(workplace.startDate) })
            : subject}
        </p>
        <Go to={buildNodePath('d01')} label={t('Открыть план')} />
      </div>
    </section>
  );
}

function MeetingCard({ day }: { readonly day: WorkingDay }) {
  const meeting = nextMeeting(day.view?.meetings ?? [], new Date());
  if (!meeting) return null;
  return (
    <section className="td-card">
      <div className="td-entry">
        <p>
          <b>{meeting.what}</b>
          {meetingWhen(meeting.at)}
        </p>
        <Go to={buildNodePath('d01c')} label={t('Подготовить')} />
      </div>
    </section>
  );
}

function useRecord(workplaceId: string) {
  const [line, setLine] = useState('');
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<{ readonly ok: boolean; readonly text: string } | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!line.trim()) return;
    setBusy(true);
    setState(null);
    try {
      await addResultLine(workplaceId, line.trim());
      setLine('');
      setState({ ok: true, text: t('Записано в профиль') });
    } catch (error) {
      const text = error instanceof Error ? error.message : '';
      setState({ ok: false, text: text || t('Не записалось, попробуйте ещё раз') });
    } finally {
      setBusy(false);
    }
  }
  return { line, setLine, busy, state, submit };
}

function ResultCard({ workplaceId }: { readonly workplaceId: string }) {
  const record = useRecord(workplaceId);
  return (
    <section className="td-card td-calm">
      <b className="td-title">{t('Запишем результат в профиль')}</b>
      <form onSubmit={(event) => void record.submit(event)}>
        <div className="td-field">
          <label htmlFor="td-result">{t('Результат')}</label>
          <textarea
            id="td-result"
            maxLength={240}
            placeholder={t('Например: запустили еженедельный релиз')}
            value={record.line}
            onChange={(event) => record.setLine(event.currentTarget.value)}
          />
        </div>
        {record.state ? (
          <StatusLine state={record.state.ok ? 'ok' : 'err'} text={record.state.text} />
        ) : null}
        <div className="td-calm-acts td-stack">
          <button
            className="btn is-line"
            type="submit"
            disabled={!record.line.trim() || record.busy}
            aria-busy={record.busy || undefined}
          >
            {t('Записать в профиль')}
          </button>
          <Go to={buildNodePath('s01')} label={t('Открыть профиль')} />
        </div>
      </form>
    </section>
  );
}

/** g07z «Работаю»: день плана, ближайшая встреча и результат в профиль. */
export function WorkingCards({ day }: { readonly day: WorkingDay }) {
  return (
    <>
      <PlanCard day={day} />
      <MeetingCard day={day} />
      {day.workplace ? <ResultCard workplaceId={day.workplace.id} /> : null}
    </>
  );
}
