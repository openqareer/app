import { useEffect, useId, useState } from 'react';
import type { HhConfirmableResume } from '../../../../shared/hhCandidateSession';
import { t } from '../../../../shared/i18n/t';
import type { HhResumeItem } from '../../connections/hhSessionPoll';
import { ResumeContent } from '../apply/hh/HhResumeContent';
import { Button, StatusLine } from '../kit';
import { autoApplyResumes, confirmForAutoApply, readForAutoApply } from './hhResumeSession';
import { ErrorLine } from './parts';

/** B982: резюме hh.ru, которые кандидат подтверждает для автооткликов, — в окне «Сменить резюме». */
export interface AutoApplyResumes {
  readonly of: (id: string) => HhConfirmableResume | undefined;
  readonly read: (item: HhResumeItem) => Promise<void>;
  readonly confirm: (id: string, mark: string | null) => Promise<void>;
}

/** `null` — ещё не загрузилось или автоотклики кандидату не предлагаются. */
export function useAutoApplyResumes(listed: readonly HhResumeItem[]): AutoApplyResumes | null {
  const [resumes, setResumes] = useState<readonly HhConfirmableResume[] | null>(null);
  useEffect(() => {
    let isShown = true;
    void autoApplyResumes().then((loaded) => {
      if (isShown) setResumes(loaded);
    });
    return () => {
      isShown = false;
    };
  }, []);
  if (!resumes) return null;
  return {
    of: (id) => resumes.find((resume) => resume.id === id),
    read: async (item) => setResumes(await readForAutoApply(item, listed)),
    confirm: async (id, mark) => setResumes(await confirmForAutoApply(id, mark)),
  };
}

type Phase = 'closed' | 'reading' | 'unread' | 'open' | 'saving' | 'unsaved';

interface TextProps {
  readonly resume: HhConfirmableResume;
  readonly phase: Phase;
  readonly onConfirm: (mark: string | null) => void;
}

/** Прочитанный текст в прокрутке и решение под ним. */
function ShownText({ resume, phase, onConfirm }: TextProps) {
  const { sections, mark, state, title } = resume;
  if (!sections || !mark) return null;
  const isConfirmed = state === 'confirmed';
  return (
    <>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Фокус нужен для прокрутки текста с клавиатуры. */}
      <div className="hh-auto-text" role="region" aria-label={title} tabIndex={0}>
        <ResumeContent sections={sections} />
      </div>
      {phase === 'unsaved' ? <ErrorLine text={t('Резюме не сохранилось')} /> : null}
      <div className="hh-choose-acts">
        <Button
          size="sm"
          busy={phase === 'saving'}
          onClick={() => onConfirm(isConfirmed ? null : mark)}
        >
          {isConfirmed ? t('Снять подтверждение') : t('Подтвердить для автооткликов')}
        </Button>
      </div>
    </>
  );
}

interface StateProps extends Pick<HhConfirmableResume, 'state'> {
  readonly isPicked: boolean;
}

function StateLine({ state, isPicked }: StateProps) {
  if (state === 'confirmed')
    return <StatusLine state="ok" text={t('Подтверждено для автооткликов')} />;
  if (state === 'changed')
    return <StatusLine state="err" text={t('Изменилось, подтвердите заново')} />;
  // С другим подтверждённым резюме вместо выбранного автоотклик не уйдёт: это видно до запуска.
  return isPicked ? <StatusLine state="err" text={t('Не подтверждено для автооткликов')} /> : null;
}

interface Props {
  readonly item: HhResumeItem;
  readonly auto: AutoApplyResumes;
  readonly isPicked: boolean;
}

export function HhAutoApplyResume({ item, auto, isPicked }: Props) {
  const id = useId();
  const [phase, setPhase] = useState<Phase>('closed');
  const resume = auto.of(item.id);
  // Каждый раз показываем то, что на hh.ru сейчас: прежнее чтение могло устареть.
  const read = () => {
    setPhase('reading');
    auto.read(item).then(
      () => setPhase('open'),
      () => setPhase('unread'),
    );
  };
  const confirm = (mark: string | null) => {
    setPhase('saving');
    auto.confirm(item.id, mark).then(
      () => setPhase('open'),
      () => setPhase('unsaved'),
    );
  };
  // Одно состояние за раз: пока читаем или не вышло, прежнее не показываем.
  const isSettled = phase === 'closed' || phase === 'open';
  const isOpen = phase !== 'closed';
  const hasText = phase === 'open' || phase === 'saving' || phase === 'unsaved';
  return (
    <>
      {resume && isSettled ? <StateLine state={resume.state} isPicked={isPicked} /> : null}
      <div className="hh-auto">
        <button
          className="res-act"
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          aria-label={`${isOpen ? t('Скрыть текст') : t('Показать текст')}: ${item.title}`}
          onClick={isOpen ? () => setPhase('closed') : read}
        >
          {isOpen ? t('Скрыть текст') : t('Показать текст')}
        </button>
        <div id={id} hidden={!isOpen}>
          {phase === 'reading' ? (
            <StatusLine state="wait" text={t('Читаем резюме на hh.ru…')} />
          ) : null}
          {phase === 'unread' ? (
            <ErrorLine text={t('Резюме не прочиталось')} onRetry={read} />
          ) : null}
          {hasText && resume ? (
            <ShownText resume={resume} phase={phase} onConfirm={confirm} />
          ) : null}
        </div>
      </div>
    </>
  );
}
