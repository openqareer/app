import { termAppears } from './requirementTerm';
import { provenRequirement, type ResumeRelevance } from './resumeRelevance';
import { isResultBullet } from './resumeResult';
import type {
  ResumeEditChoices,
  ResumeEditDecision,
  ResumeVacancyEdit,
} from '../../shared/resumeVacancyEdits';
import type { ResumeAssertion, ResumeDocument, ResumeExperience, TargetedResumeSlice } from './resumeStudioTypes';

interface Lift {
  readonly id: string;
  readonly bullet: ResumeAssertion;
  readonly why: string;
  /** Встаёт выше; иначе меняется только текст. */
  readonly raised: boolean;
}

/** По чему пункт поднимается: какому требованию он отвечает и уступают ли ему место результаты. */
export interface Lifting {
  readonly answer: (bullet: ResumeAssertion) => string | null;
  readonly resultsFirst: boolean;
  /** Пункты с текстом кандидата: он остаётся, даже если сам пункт больше не поднимается. */
  readonly rewritten: ReadonlySet<string>;
}

const cardAnswer = ({ requirements }: TargetedResumeSlice, { value }: ResumeAssertion): string | null =>
  requirements.find(({ requirement }) => termAppears(requirement, value))?.requirement ?? null;

/** До B990: только слова карточки вакансии. */
export const cardLifting = (slice: TargetedResumeSlice): Lifting => ({
  answer: (bullet) => cardAnswer(slice, bullet),
  resultsFirst: false,
  rewritten: new Set(),
});

/** B990: требование подтверждает разбор вакансии, слова карточки его дополняют; результаты места остаются первыми. */
export const provenLifting = (
  slice: TargetedResumeSlice,
  relevance: ResumeRelevance,
  { texts }: Pick<ResumeEditChoices, 'texts'>,
): Lifting => ({
  answer: (bullet) => provenRequirement(relevance, bullet) ?? cardAnswer(slice, bullet),
  resultsFirst: true,
  rewritten: new Set(Object.keys(texts)),
});

const editId = (place: ResumeExperience, bullet: ResumeAssertion) =>
  `${place.id}:${bullet.memoryId}`;

/** Формулировка кандидата; числа, которого в исправленном факте уже нет, она не возвращает (B955). */
function rewritten(choices: ResumeEditChoices, id: string, { value }: ResumeAssertion): string {
  const text = choices.texts[id];
  return text !== undefined && keepsSourceNumbers(text, value) ? text : value;
}

/** Первый пункт, выше которого встают поднятые. */
const firstOther = ({ bullets }: ResumeExperience, { answer, resultsFirst }: Lifting): number =>
  bullets.findIndex((item) => !answer(item) && !(resultsFirst && isResultBullet(item)));

/** Пункты места, отвечающие требованиям и стоящие ниже не отвечающих: их и поднимает версия. */
function liftsOf(place: ResumeExperience, lifting: Lifting): Lift[] {
  const at = firstOther(place, lifting);
  return place.bullets.flatMap((bullet, index) => {
    const id = editId(place, bullet);
    const raised = at !== -1 && index > at;
    const why = raised || lifting.rewritten.has(id) ? lifting.answer(bullet) : null;
    return why ? [{ id, bullet, why, raised }] : [];
  });
}

/** Правки версии под вакансию в порядке резюме; решения кандидата уже учтены. */
export function resumeVacancyEdits(
  slice: TargetedResumeSlice,
  choices: ResumeEditChoices,
  lifting: Lifting = cardLifting(slice),
): ResumeVacancyEdit[] {
  return slice.document.experience.flatMap((place) =>
    liftsOf(place, lifting).map(({ id, bullet, why }) => {
      const cancelled = choices.cancelled.includes(id);
      return {
        id,
        text: cancelled ? bullet.value : rewritten(choices, id, bullet),
        why,
        cancelled,
      };
    }),
  );
}

function tailoredPlace(place: ResumeExperience, lifting: Lifting, choices: ResumeEditChoices): ResumeExperience {
  const active = liftsOf(place, lifting).filter(({ id }) => !choices.cancelled.includes(id));
  if (active.length === 0) return place;
  const texts = new Map(active.map(({ id, bullet }) => [bullet, { ...bullet, value: rewritten(choices, id, bullet) }]));
  const raised = new Set(active.flatMap(({ bullet, raised: up }) => (up ? [bullet] : [])));
  const rest = place.bullets.filter((bullet) => !raised.has(bullet));
  // Без поднятых места для них нет: порядок прежний.
  const at = raised.size > 0 ? firstOther(place, lifting) : rest.length;
  const bullets = [...rest.slice(0, at), ...raised, ...rest.slice(at)];
  return { ...place, bullets: bullets.map((bullet) => texts.get(bullet) ?? bullet) };
}

/** Версия под вакансию с правками: нужные пункты выше, отменённые остаются на месте. */
export function tailorResumeSlice(
  slice: TargetedResumeSlice,
  choices: ResumeEditChoices,
  lifting: Lifting = cardLifting(slice),
): TargetedResumeSlice {
  return {
    ...slice,
    document: {
      ...slice.document,
      experience: slice.document.experience.map((place) => tailoredPlace(place, lifting, choices)),
    },
  };
}

/**
 * Правки, которые есть в показанном резюме: пункт напечатан и стоит выше прежнего соседа. Отменённая остаётся
 * всегда (своё решение можно вернуть), переписанная кандидатом — пока напечатана.
 */
export function shownEdits(
  edits: readonly ResumeVacancyEdit[],
  slice: TargetedResumeSlice,
  shown: ResumeDocument,
): ResumeVacancyEdit[] {
  const isShown = ({ id, text, cancelled }: ResumeVacancyEdit) =>
    slice.document.experience.some((place) => {
      const own = place.bullets.findIndex((bullet) => editId(place, bullet) === id);
      if (own === -1) return false;
      // Отменённая в счётчик не входит и остаётся в списке: иначе её не вернуть.
      if (cancelled) return true;
      const printed = shown.experience.find((item) => item.id === place.id)?.bullets.map(({ memoryId }) => memoryId) ?? [];
      const at = printed.indexOf(place.bullets[own]!.memoryId);
      // Строки нет на листе («Не вошло») — и правки в этом резюме нет, даже переписанной.
      if (at === -1) return false;
      if (text !== place.bullets[own]!.value) return true;
      const above = new Set(place.bullets.slice(0, own).map(({ memoryId }) => memoryId));
      return printed.slice(at + 1).some((item) => above.has(item));
    });
  return edits.filter(isShown);
}

/** Числа в изменённом тексте — только те, что есть в исходном пункте профиля. */
export function keepsSourceNumbers(text: string, source: string): boolean {
  const numbers = (value: string) => value.match(/\d+(?:[.,]\d+)*/gu) ?? [];
  const known = new Set(numbers(source));
  return numbers(text).every((item) => known.has(item));
}

/** Исходный текст пункта правки; `null` — такой правки в резюме нет. */
export function editSource(
  slice: TargetedResumeSlice,
  id: string,
  lifting: Lifting = cardLifting(slice),
): string | null {
  return (
    slice.document.experience
      .flatMap((place) => liftsOf(place, lifting))
      .find((item) => item.id === id)?.bullet.value ?? null
  );
}

export function withDecision(
  choices: ResumeEditChoices,
  decision: Extract<ResumeEditDecision, { action: 'cancel' | 'restore' | 'text' }>,
  source: string,
): ResumeEditChoices {
  const others = choices.cancelled.filter((id) => id !== decision.id);
  if (decision.action === 'cancel')
    return { ...choices, cancelled: [...others, decision.id].sort() };
  if (decision.action === 'restore') return { ...choices, cancelled: others };
  const rest = Object.fromEntries(
    Object.entries(choices.texts).filter(([id]) => id !== decision.id),
  );
  return {
    ...choices,
    cancelled: others,
    texts: decision.text === source ? rest : { ...rest, [decision.id]: decision.text },
  };
}
