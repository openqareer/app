import { t } from '../../../../shared/i18n/t';
import { useId, useState } from 'react';
import type { HhResumeItem } from '../../connections/hhSessionPoll';
import { isHhVpnCheck } from '../../../../shared/hhVpnCheck';
import { hhVpnText } from '../../connections/hhVpn';
import { Button, ResultLine, StatusLine } from '../kit';
import { chooseHhResume, readHhResumeList, refreshHhProfile } from './hhResumeSession';
import {
  refreshLinkedInProfile,
  showLinkedInWindow,
  watchLinkedInNeedsPerson,
  type LinkedInRefreshOutcome,
} from './linkedinSession';
import { HhAutoApplyResume, useAutoApplyResumes, type AutoApplyResumes } from './HhAutoApplyResume';
import { ErrorLine } from './parts';

export type HhRowState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'reading' }
  | { readonly kind: 'signin' }
  | { readonly kind: 'person' }
  | { readonly kind: 'captcha' }
  | { readonly kind: 'empty' }
  | {
      readonly kind: 'choose';
      readonly resumes: readonly HhResumeItem[];
      readonly listed?: readonly HhResumeItem[] | undefined;
      readonly selectedId: string | null;
    }
  | { readonly kind: 'done'; readonly text: string }
  | { readonly kind: 'error'; readonly text: string; readonly retry: () => void };

type Flow = 'refresh' | 'change';

const FAILED: Record<Flow, string> = {
  refresh: t('Профиль из hh.ru не обновился'),
  change: t('Резюме hh.ru не прочитались'),
};

const READING = {
  hh: t('Читаем резюме на hh.ru…'),
  linkedin: t('Читаем профиль в LinkedIn…'),
} as const;

/** Вход в окне hh.ru до исхода (сбой окна — входа нет); код сессии грузится по нажатию. */
async function signInToHh(): Promise<boolean> {
  const desktop = await import('../apply/hh/hhDesktop');
  return desktop.signInToHh().catch(() => false);
}

async function showHhCaptcha(): Promise<void> {
  const desktop = await import('../apply/hh/hhDesktop');
  await desktop.showHhCaptcha().catch(() => false);
}

/** Фоновый импорт LinkedIn; сбой без своего текста — общий. */
async function linkedInOutcome(
  onPerson: (needed: boolean) => void,
): Promise<LinkedInRefreshOutcome> {
  const stop = await watchLinkedInNeedsPerson(onPerson).catch(() => () => undefined);
  return refreshLinkedInProfile()
    .catch(() => ({ ok: false, message: t('Профиль из LinkedIn не обновился') }))
    .finally(stop);
}

function outcomeState(outcome: LinkedInRefreshOutcome, retry: () => void): HhRowState {
  return outcome.ok
    ? { kind: 'done', text: outcome.message }
    : { kind: 'error', text: outcome.message, retry };
}

function failedState(flow: Flow, reason: unknown, retry: () => void): HhRowState {
  if (reason instanceof Error && reason.message === 'hh_captcha') return { kind: 'captcha' };
  return { kind: 'error', text: isHhVpnCheck(reason) ? hhVpnText() : FAILED[flow], retry };
}

/** Чтение hh.ru; вход виден — строка перечитывается, даже если профиль не обновился (B704). */
async function runHh(
  flow: Flow,
  setState: (state: HhRowState) => void,
  onRefreshed: () => void,
  retry: () => void,
): Promise<void> {
  let signedIn = false;
  try {
    const list = await readHhResumeList();
    signedIn = list.kind !== 'signin';
    if (list.kind !== 'ready') {
      setState({ kind: list.kind });
    } else if (flow === 'change') {
      const { resumes, listed, selectedId } = list;
      setState({ kind: 'choose', resumes, listed, selectedId });
    } else {
      const unchanged = await refreshHhProfile(list.resumes, list.selectedId);
      setState({ kind: 'done', text: unchanged ?? t('Профиль обновлён из hh.ru') });
    }
  } catch (reason: unknown) {
    setState(failedState(flow, reason, retry));
  }
  if (signedIn) onRefreshed();
}

/** «Обновить сейчас» и «Сменить резюме» строки hh.ru (у LinkedIn — только «Обновить сейчас»): итог — строкой под ней. */
export function useHhRowActions(onRefreshed: () => void, platform: 'hh' | 'linkedin' = 'hh') {
  const [state, setState] = useState<HhRowState>({ kind: 'idle' });

  const close = () => setState({ kind: 'idle' });
  const leave = (open: () => Promise<void>) => () => {
    close();
    void open();
  };

  async function refreshLinkedIn() {
    setState({ kind: 'reading' });
    const outcome = await linkedInOutcome((needed) =>
      setState({ kind: needed ? 'person' : 'reading' }),
    );
    if (outcome.ok) onRefreshed();
    setState(outcomeState(outcome, () => void refreshLinkedIn()));
  }

  async function run(flow: Flow) {
    if (platform === 'linkedin') return refreshLinkedIn();
    setState({ kind: 'reading' });
    await runHh(flow, setState, onRefreshed, () => void run(flow));
  }

  /** B704: вход заново на месте строки; после него данные hh.ru читаются сразу. */
  async function connect() {
    close();
    if (await signInToHh()) await run('refresh');
  }

  async function choose(resumes: readonly HhResumeItem[], chosen: HhResumeItem) {
    await chooseHhResume(resumes, chosen);
    setState({ kind: 'done', text: t('Резюме для откликов: {title}', { title: chosen.title }) });
  }

  return {
    state,
    platform,
    refresh: () => void run('refresh'),
    change: () => void run('change'),
    choose,
    connect: () => void connect(),
    signIn: () => void connect(),
    captcha: leave(showHhCaptcha),
    close,
  };
}

interface ChooserProps {
  readonly resumes: readonly HhResumeItem[];
  /** Весь прочитанный список: его сохраняет чтение текста. */
  readonly listed: readonly HhResumeItem[];
  readonly selectedId: string | null;
  readonly onChoose: (chosen: HhResumeItem) => Promise<void>;
  readonly onClose: () => void;
}

interface PicksProps {
  readonly resumes: readonly HhResumeItem[];
  readonly picked: string | null;
  readonly onPick: (id: string) => void;
  readonly auto: AutoApplyResumes | null;
}

function ResumePicks({ resumes, picked, onPick, auto }: PicksProps) {
  const name = useId();
  return (
    <ul className="hh2-picks" aria-label={t('Резюме на hh.ru')}>
      {resumes.map((resume) => (
        <li className="hh2-pick" key={resume.id}>
          <label className="vt-opt">
            <input
              type="radio"
              name={name}
              checked={picked === resume.id}
              onChange={() => onPick(resume.id)}
            />
            <span className="vt-opt-t">
              <b>{resume.title}</b>
              {auto?.of(resume.id)?.hidden ? (
                <span className="hh2-sub">{t('Скрыто на hh.ru')}</span>
              ) : null}
              {resume.updatedLabel ? <span className="hh2-sub">{resume.updatedLabel}</span> : null}
            </span>
          </label>
          {auto ? (
            <HhAutoApplyResume item={resume} auto={auto} isPicked={picked === resume.id} />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** B710, n03c: резюме hh.ru в самой строке, как при отклике; выбранное — то, которым уходят отклики. */
function ResumeChooser({ resumes, listed, selectedId, onChoose, onClose }: ChooserProps) {
  const auto = useAutoApplyResumes(listed);
  const [picked, setPicked] = useState(selectedId ?? resumes[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const chosen = resumes.find((resume) => resume.id === picked);
  async function confirm() {
    if (!chosen) return;
    setBusy(true);
    setFailed(false);
    try {
      await onChoose(chosen);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }
  return (
    <fieldset className="hh-choose">
      <legend className="set-t">{t('Какое резюме hh.ru взять')}</legend>
      <ResumePicks resumes={resumes} picked={picked} onPick={setPicked} auto={auto} />
      {failed ? <ErrorLine text={t('Резюме не сохранилось')} /> : null}
      <div className="hh-choose-acts">
        <Button variant="primary" busy={busy} disabled={!chosen} onClick={() => void confirm()}>
          {t('Выбрать резюме')}
        </Button>
        <button className="res-act" type="button" onClick={onClose}>
          {t('Отмена')}
        </button>
      </div>
    </fieldset>
  );
}

/** Итог действия под строкой hh.ru. */
export function HhRowResult({ actions }: { readonly actions: ReturnType<typeof useHhRowActions> }) {
  const { state } = actions;
  switch (state.kind) {
    case 'reading':
      return <StatusLine state="wait" text={READING[actions.platform]} />;
    case 'signin': {
      const signIn = (
        <button className="res-act" type="button" onClick={actions.signIn}>
          {t('Войти в hh.ru')}
        </button>
      );
      return <StatusLine state="err" text={t('Нужен вход в hh.ru')} action={signIn} />;
    }
    case 'person': {
      const open = (
        <button className="res-act" type="button" onClick={() => void showLinkedInWindow()}>
          {t('Открыть окно')}
        </button>
      );
      return <StatusLine state="err" text={t('Нужен вход в LinkedIn')} action={open} />;
    }
    case 'captcha': {
      const open = (
        <button className="res-act" type="button" onClick={actions.captcha}>
          {t('Открыть окно hh.ru')}
        </button>
      );
      return <StatusLine state="err" text={t('hh.ru просит пройти проверку')} action={open} />;
    }
    case 'empty':
      return <StatusLine state="err" text={t('На hh.ru у вас нет резюме')} />;
    case 'choose':
      return (
        <ResumeChooser
          resumes={state.resumes}
          listed={state.listed ?? state.resumes}
          selectedId={state.selectedId}
          onChoose={(chosen) => actions.choose(state.listed ?? state.resumes, chosen)}
          onClose={actions.close}
        />
      );
    case 'done':
      return <ResultLine text={state.text} />;
    case 'error':
      return <ErrorLine text={state.text} onRetry={state.retry} />;
    default:
      return null;
  }
}
