import { useEffect, useRef } from 'react';
import type { ApplicationQuestionnaire } from '../../../../shared/applicationQuestionnaire';
import type { LetterScreenState } from '../../vacancies/vacancyLetterController';
import { useShell } from '../shell/ShellContext';
import type { AtsFlow } from './ats/useAtsFlow';
import type { QuestionnaireState } from './FormStep';
import { parseStep, stepOpening, type ApplyStep } from './model/applyModel';
import { answerOf, draftOf, readiness } from './model/formModel';

/** Переводит к полю вопроса: прокрутка и фокус, без смены адреса. `false` — поля на экране нет. */
export function focusField(fieldId: string): boolean {
  const field = document.getElementById(fieldId);
  field?.scrollIntoView?.({ block: 'center' });
  field?.focus({ preventScroll: true });
  return field !== null;
}

/** Первый вопрос без ответа: сначала обязательные — их число названо в «Откликах». */
export function firstUnanswered(form: ApplicationQuestionnaire): string | null {
  const draft = draftOf(form);
  const empty = form.questions.find(({ id }) => !answerOf(draft, id).trim());
  return (readiness(form.questions, draft).nextRequired ?? empty)?.id ?? null;
}

/** Лист на 390 появляется не сразу: столько кадров ждём поле. */
const FRAMES = 60;

/** Кандидат уже правит письмо: фокус у него не забираем. */
const editsLetter = () => document.activeElement?.matches('[data-block="letter"] textarea') === true;

function showBlock(): boolean {
  const block = document.querySelector<HTMLElement>('[data-block="form"]');
  block?.scrollIntoView?.({ block: 'start' });
  block?.focus({ preventScroll: true });
  return block !== null;
}

interface OpenQuestions {
  /** Адрес экрана просит анкету (`?step=form`). */
  readonly asked: boolean;
  readonly form: ApplicationQuestionnaire | null;
  /** Анкета уже на экране: страница и форма сайта прочитаны. */
  readonly shown: boolean;
  /** Письмо над вопросами ещё собирается: с ним сдвинется страница. */
  readonly letterLoading: boolean;
}

/** B965: «Заполнить» в «Откликах» открывает вопросы, а не начало страницы с письмом. */
function useOpenQuestions({ asked, form, shown, letterLoading }: OpenQuestions): void {
  const wanted = useRef(asked);
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (!wanted.current || !shown || !form) return;
    const id = firstUnanswered(form);
    let left = FRAMES;
    let frame = 0;
    const open = () => {
      const found = editsLetter() || (id ? focusField(`qa-${id}`) : showBlock());
      left -= 1;
      if (!found && left > 0) {
        frame = window.requestAnimationFrame(open);
        return;
      }
      if (!found) return;
      wanted.current = false;
      opened.current = id ? `qa-${id}` : null;
    };
    // Кадром позже: лист на 390 сначала ставит фокус на своё первое поле.
    frame = window.requestAnimationFrame(open);
    return () => window.cancelAnimationFrame(frame);
  }, [form, shown]);

  useEffect(() => {
    const field = opened.current;
    if (letterLoading || !field || document.activeElement?.id !== field) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(field)?.scrollIntoView?.({ block: 'center' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [letterLoading]);
}

interface StepOpening {
  readonly step: ApplyStep;
  readonly shown: ApplyStep;
  readonly approvalPending: boolean;
  readonly questionnaire: QuestionnaireState;
  readonly ats: AtsFlow;
  readonly letter: LetterScreenState;
}

/** Читается ли ещё шаг из адреса; анкета из адреса, прочитанная до конца, открывается на вопросах. */
export function useStepOpening(input: StepOpening): boolean {
  const { step, shown, approvalPending, questionnaire, ats, letter } = input;
  const { search } = useShell();
  const opening = stepOpening({ step, approvalPending, formLoading: questionnaire.loading });
  const site = ats.apply?.state.kind;
  useOpenQuestions({
    asked: parseStep(search) === 'form',
    form: questionnaire.form,
    shown: !opening && shown === 'form' && site !== 'reading' && site !== 'read_failed',
    letterLoading: letter.draft.loading,
  });
  return opening;
}
