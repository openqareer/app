import { t } from '../../../../shared/i18n/t';
import { importOrder } from '../../i18n/importOrder';
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import type { CandidateStatusId } from '../../../../shared/candidateStatus';
import { getResumeStudio } from '../../resume/resumeApi';
import { forgetSharedRead } from '../../resume/sharedRead';
import { RESUME_FILE_ACCEPT } from '../../workspace/readResumeFile';
import { changeStatus } from '../profile/statusChoice';
import { useHhOffered } from '../profile/hhOffer';
import { resetResumeImport, useResumeImport } from '../profile/resumeImportStore';
import { Button, Icon, Link, StatusLine, type IconName } from '../kit';
import { ReplaceDialog, useUpload } from '../profile/SourcesScreen';
import { loadFreshCampaign } from '../career/careerApi';
import { useNarrowScreen } from '../career/useNarrowScreen';
import { buildNodePath } from '../routes';
import { CONSULTANT_PATH } from '../shell/navigation';
import { DEFAULT_GOAL, START_GOALS, START_GOAL_SHORT } from './startModel';
import { NEW_ENTRY_ID } from '../profile/newExperience';
import { useLoad } from './useLoad';
import { DoneStep, type SearchRole } from './StartDone';
import { ReadingStep } from './StartReading';
import './start.css';

interface StartScreenProps {
  /** Цель уже выбрана и сохранена (или выбор пропущен): шаг «Ваш опыт». */
  readonly onGoalSaved: () => void;
  readonly onFinish: () => void;
}

interface OpenNowProps {
  /** После разбора на телефоне действия показаны карточками (макет g03, 390). */
  readonly done?: boolean;
  /** Вакансии уже ведёт главная кнопка — второй раз их не предлагаем. */
  readonly vacancies?: boolean;
}

function OpenNow({ done = false, vacancies = true }: OpenNowProps) {
  return (
    <section
      className={done ? 'st-card st-open is-done' : 'st-card st-open'}
      aria-labelledby="st-open-t"
    >
      <h2 id="st-open-t">{t('Можно уже сейчас')}</h2>
      <div className="st-open-list">
        {vacancies ? (
          <Link className="btn is-quiet" to={buildNodePath('s07')}>
            <Icon name="brief2" />
            {t('Открыть вакансии')}
            {done ? <Icon name="right" /> : null}
          </Link>
        ) : null}
        <Link className="btn is-quiet" to={CONSULTANT_PATH}>
          <Icon name="chat" />
          {t('Спросить ИИ-консультанта')}
          {done ? <Icon name="right" /> : null}
        </Link>
      </div>
    </section>
  );
}

/** Роль, по которой собран подбор, решает, что главное после разбора: вакансии или выбор роли. */
function AfterResume({
  cards,
  onFinish,
}: {
  readonly cards: boolean;
  readonly onFinish: () => void;
}) {
  const campaign = useLoad(loadFreshCampaign);
  let searchRole: SearchRole = 'none';
  if (campaign.state === 'loading') searchRole = 'reading';
  else if (campaign.state === 'ready' && campaign.data.roles.value.length > 0) searchRole = 'found';
  return (
    <>
      <DoneStep searchRole={searchRole} onFinish={onFinish} />
      <OpenNow done={cards} vacancies={searchRole === 'none'} />
    </>
  );
}

function GoalStep({
  goal,
  onPick,
  onSave,
  onSkip,
  error,
  busy,
}: {
  readonly goal: CandidateStatusId;
  readonly onPick: (goal: CandidateStatusId) => void;
  readonly onSave: () => void;
  readonly onSkip: () => void;
  readonly error: string | null;
  readonly busy: boolean;
}) {
  return (
    <section className="st-card st-next" aria-labelledby="st-next-t">
      <h2 id="st-next-t">{t('Что вы сейчас ищете?')}</h2>
      <p className="st-lede">
        {t('Начнём с того, что вам нужно сейчас. Поменять можно в любой момент.')}
      </p>
      <fieldset className="st-choice">
        <legend className="vh">{t('Что вы ищете')}</legend>
        {START_GOALS.map((option) => (
          <label className="st-opt" key={option.id}>
            <input
              type="radio"
              name="start-goal"
              checked={goal === option.id}
              onChange={() => onPick(option.id)}
            />
            <span className="st-opt-t">{option.label}</span>
            <span className="st-mark">{goal === option.id ? <Icon name="check" /> : null}</span>
          </label>
        ))}
      </fieldset>
      {error ? <StatusLine state="err" text={error} /> : null}
      <div className="st-act">
        <Button variant="primary" busy={busy} onClick={onSave}>
          {t('Выбрать цель')}
        </Button>
        <Button variant="quiet" onClick={onSkip}>
          {t('Пропустить')}
        </Button>
      </div>
    </section>
  );
}

function Alt({ icon, to, children }: { icon: IconName; to: string; children: string }) {
  return (
    <Link className="st-alt" to={to}>
      <Icon name={icon} />
      <span>{children}</span>
    </Link>
  );
}

function ResumeDrop({
  fileError,
  onFile,
}: {
  readonly fileError: string | null;
  readonly onFile: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="st-drop">
      <input
        ref={input}
        className="vh"
        type="file"
        accept={RESUME_FILE_ACCEPT}
        aria-label={t('Файл резюме')}
        tabIndex={-1}
        onChange={onFile}
      />
      <Button variant="primary" icon="file" onClick={() => input.current?.click()}>
        {t('Загрузить резюме')}
      </Button>
      <p>{t('PDF или DOCX, до 10 МБ')}</p>
      {fileError ? (
        <StatusLine
          state="err"
          text={fileError}
          action={
            <Button size="sm" onClick={() => input.current?.click()}>
              {t('Выбрать другой файл')}
            </Button>
          }
        />
      ) : null}
    </div>
  );
}

function GoalSelect({
  goal,
  onGoal,
}: {
  readonly goal: CandidateStatusId;
  readonly onGoal: (goal: CandidateStatusId) => void;
}) {
  return (
    <label className="st-goal">
      {t('Цель')}
      <select
        aria-label={t('Цель поиска')}
        value={goal}
        onChange={(event) => onGoal(event.target.value as CandidateStatusId)}
      >
        {START_GOALS.map((option) => (
          <option key={option.id} value={option.id}>
            {START_GOAL_SHORT[option.id]}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Подключения hh.ru и LinkedIn работают на компьютере; на телефоне — то, что доводится до конца. */
function OtherWays() {
  const hh = useHhOffered();
  const narrow = useNarrowScreen();
  return (
    <div className="st-alts">
      {narrow ? (
        <Alt icon="edit" to={buildNodePath('p07', { entryId: NEW_ENTRY_ID })}>
          {t('Заполнить вручную')}
        </Alt>
      ) : (
        importOrder(
          hh ? (
            <Alt key="hh" icon="brief2" to={buildNodePath('a11')}>
              {t('Импортировать из hh.ru')}
            </Alt>
          ) : null,
          <Alt key="linkedin" icon="linkedin" to={buildNodePath('a03')}>
            {t('Импортировать из LinkedIn')}
          </Alt>,
        )
      )}
      <Alt icon="mic" to={CONSULTANT_PATH}>
        {t('Расскажу сам')}
      </Alt>
    </div>
  );
}

function ExperienceStep({
  goal,
  onGoal,
  onFinish,
  fileError,
  onFile,
}: {
  readonly goal: CandidateStatusId;
  readonly onGoal: (goal: CandidateStatusId) => void;
  readonly onFinish: () => void;
  readonly fileError: string | null;
  readonly onFile: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <section className="st-card st-next" aria-labelledby="st-next-t">
      <h2 id="st-next-t">{t('Расскажите о своём опыте')}</h2>
      <p className="st-lede">
        {t('По нему покажем, кем вы можете работать и сколько за это платят.')}
      </p>
      <ResumeDrop fileError={fileError} onFile={onFile} />
      <OtherWays />
      <div className="st-act st-foot">
        <GoalSelect goal={goal} onGoal={onGoal} />
        <Button variant="quiet" onClick={onFinish}>
          {t('Пропустить')}
        </Button>
      </div>
    </section>
  );
}

function ImportError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="st-card st-next">
      <StatusLine
        state="err"
        text={message}
        action={<Button onClick={onRetry}>{t('Загрузить снова')}</Button>}
      />
    </section>
  );
}

/**
 * B877: резюме могли разобрать до этого шага (профиль, вкладка рядом, перезагрузка) — это знает
 * сервер, и второй раз файл не просим. `parsed` — профиль прочитан из файла.
 */
async function resumeOnServer(): Promise<{ readonly places: boolean; readonly parsed: boolean }> {
  forgetSharedRead('resume');
  try {
    const { draft, reader } = await getResumeStudio();
    return { places: !!draft?.experience.length, parsed: !!reader };
  } catch {
    return { places: false, parsed: false };
  }
}

function useStartState(onGoalSaved: () => void, onFinish: () => void) {
  const [step, setStep] = useState<'goal' | 'experience' | 'read'>('goal');
  const [goal, setGoal] = useState<CandidateStatusId>(DEFAULT_GOAL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upload = useUpload();

  const skipGoal = async () => {
    setBusy(true);
    const resume = await resumeOnServer();
    setBusy(false);
    if (resume.parsed && resume.places) return onFinish();
    setStep(resume.parsed ? 'read' : 'experience');
  };

  const saveGoal = async () => {
    setBusy(true);
    setError(null);
    try {
      await changeStatus({ status: goal, targetProfession: '' }, {});
      const resume = await resumeOnServer();
      if (resume.places) return onFinish();
      onGoalSaved();
      setStep(resume.parsed ? 'read' : 'experience');
    } catch {
      setError(t('Не удалось сохранить цель. Попробуйте ещё раз.'));
    } finally {
      setBusy(false);
    }
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void upload.choose(file);
  };
  return { step, setStep, goal, setGoal, busy, error, upload, saveGoal, skipGoal, onFile };
}

/** Макет today-start.html «Опыт уже есть: заменить?». */
function StartReplace({ upload }: { readonly upload: ReturnType<typeof useUpload> }) {
  const { state, run, cancel } = upload;
  return (
    <ReplaceDialog
      state={state}
      onCancel={cancel}
      onReplace={() => state.step === 'confirm' && run(state.file)}
    />
  );
}

/** Макет today-start.html (o01 → o02 → o03 → g03): первый день, когда дел ещё нет. */
export function StartScreen({ onGoalSaved, onFinish }: StartScreenProps) {
  const state = useStartState(onGoalSaved, onFinish);
  const resume = useResumeImport();
  const narrow = useNarrowScreen();
  // Разбор увиден здесь: «Скрыть» на плашке не должен вернуть шаг загрузки (B877).
  if (resume.step === 'done' && state.step !== 'read') state.setStep('read');
  let body;
  let openNow: ReactNode = <OpenNow />;
  const startOver = () => {
    state.upload.cancel();
    resetResumeImport();
  };
  if (resume.step === 'reading') {
    body = <ReadingStep draft={resume.draft} onFinish={onFinish} onRestart={startOver} />;
  } else if (resume.step === 'error') {
    body = <ImportError message={resume.message} onRetry={startOver} />;
  } else if (resume.step === 'done' || state.step === 'read') {
    body = <AfterResume cards={narrow && resume.step === 'done'} onFinish={onFinish} />;
    openNow = null;
  } else if (state.step === 'goal') {
    body = (
      <GoalStep
        goal={state.goal}
        onPick={state.setGoal}
        onSave={() => void state.saveGoal()}
        onSkip={() => void state.skipGoal()}
        error={state.error}
        busy={state.busy}
      />
    );
  } else {
    body = (
      <ExperienceStep
        goal={state.goal}
        onGoal={state.setGoal}
        onFinish={onFinish}
        fileError={state.upload.state.step === 'error' ? state.upload.state.message : null}
        onFile={state.onFile}
      />
    );
  }
  return (
    <div className="col" data-b640-start="">
      {body}
      {openNow}
      <StartReplace upload={state.upload} />
    </div>
  );
}
