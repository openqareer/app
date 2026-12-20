import { t } from '../../../../../shared/i18n/t';
import { scoreInterviewAnswerWithQuotes } from '../../../../../server/domain/interviewAnswerReview';
import {
  extractSystemDesignSchema,
  type SchemaNodeKind,
  type SystemDesignSchema,
} from '../../../../../server/domain/systemDesignSchema';

import type { TrainingCase } from '../../../../../server/domain/trainingCase';

/** I3: тренировка System Design — задача, ответ со схемой и критериями, разбор. */

export type PracticeChoice = 'start' | 'resume' | 'review' | 'other';

const CRITERIA = [
  ['requirements', t('Требования')],
  ['architecture', t('Архитектура')],
  ['tradeoffs', t('Компромиссы')],
  ['operations', t('Эксплуатация')],
] as const;

const CASE_CRITERIA_TITLES = [
  ['requirements', t('Цели и ограничения')],
  ['architecture', t('Решение')],
  ['tradeoffs', t('Компромиссы')],
  ['operations', t('Контроль')],
] as const;

const criteriaOf = (kind: TrainingCase = 'system'): readonly (readonly [string, string])[] =>
  kind === 'system' ? CRITERIA : CASE_CRITERIA_TITLES;

const QUOTE_SHOWN = 120;

/** Задача с сервера пригодна для показа: заголовок, условие, пункты и время. */
export function isShownTask(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const task = value as Record<string, unknown>;
  const text = (field: unknown) => typeof field === 'string' && field.trim() !== '';
  return (
    text(task.title) &&
    text(task.prompt) &&
    Array.isArray(task.points) &&
    task.points.length > 0 &&
    task.points.every(text) &&
    typeof task.timeLimitMinutes === 'number' &&
    task.timeLimitMinutes > 0
  );
}

/** Пункты «Что важно в задаче»: свои у задачи (B750), у старой — предложения условия. */
export function shownPoints(task: {
  readonly prompt: string;
  readonly points?: readonly string[];
}): string[] {
  return task.points?.length ? [...task.points] : taskPoints(task.prompt);
}

/** Условие задачи по предложениям: это пункты «Что важно в задаче». */
export function taskPoints(prompt: string): string[] {
  return (prompt.match(/[^.!?]+[.!?]?/gu) ?? []).map((part) => part.trim()).filter(Boolean);
}

/**
 * Незаконченная тренировка System Design этого отклика продолжается, законченная
 * с ответом открывает разбор; любую другую незаконченную сначала надо закончить.
 */
export function practiceChoice(
  current: {
    readonly status: string;
    readonly applicationId: string | null;
    readonly questionTypes: readonly string[];
    readonly questions: readonly { readonly answer?: unknown }[];
  } | null,
  responseId: string,
): PracticeChoice {
  if (!current) return 'start';
  const own =
    current.applicationId === responseId && current.questionTypes.includes('system_design');
  const over = current.status === 'completed' || current.status === 'interrupted';
  if (over) return own && current.questions[0]?.answer ? 'review' : 'start';
  return own ? 'resume' : 'other';
}

/** Сколько целых минут осталось от начала тренировки. */
/** «1 минута», «3 минуты», «33 минуты», «45 минут». */
export function minutesLabel(minutes: number): string {
  return t('{minutes, plural, one {# минута} few {# минуты} many {# минут} other {# минуты}}', { minutes });
}

export function minutesLeft(startedAt: string, limitMinutes: number, now: number): number {
  const spent = (now - Date.parse(startedAt)) / 60_000;
  // Часы сервера впереди часов браузера дают «46 из 45»: больше лимита не показываем.
  return Math.min(limitMinutes, Math.max(0, Math.ceil(limitMinutes - spent - 1e-9)));
}

export interface LiveCriterion {
  readonly key: string;
  readonly title: string;
  readonly sub: string;
  readonly tag: string;
  readonly ok: boolean;
}

function shortQuote(quote: string): string {
  return quote.length > QUOTE_SHOWN ? `${quote.slice(0, QUOTE_SHOWN - 1).trimEnd()}…` : quote;
}

/** Критерии по мере ответа: те же правила, что у разбора, без модели. */
export function liveCriteria(answer: string, kind: TrainingCase = 'system'): LiveCriterion[] {
  const criteria = answer.trim()
    ? scoreInterviewAnswerWithQuotes(answer, 'system_design', kind).criteria
    : {};
  return criteriaOf(kind).map(([key, title]) => {
    const criterion = criteria[key] as { points: number; quote?: string } | undefined;
    const sounded = Boolean(criterion && criterion.points > 0);
    return {
      key,
      title,
      sub: sounded && criterion?.quote ? shortQuote(criterion.quote) : t('Пока не звучало'),
      tag: sounded ? t('прозвучало') : t('не звучало'),
      ok: sounded,
    };
  });
}

/* ---------- Схема по ответу и правки кандидата ---------- */

export interface SchemaBlock {
  readonly id: string;
  readonly label: string;
}

export type SchemaEdit =
  | { readonly op: 'rename'; readonly id: string; readonly label: string }
  | { readonly op: 'move'; readonly id: string; readonly by: -1 | 1 }
  | { readonly op: 'remove'; readonly id: string }
  | { readonly op: 'add'; readonly id: string; readonly label: string };

export const renameBlock = (id: string, label: string): SchemaEdit => ({ op: 'rename', id, label });
export const moveBlock = (id: string, by: -1 | 1): SchemaEdit => ({ op: 'move', id, by });
export const removeBlock = (id: string): SchemaEdit => ({ op: 'remove', id });

let added = 0;
/** Новый блок: id без знаков вне `[a-z0-9_-]`, как требует сервер. */
export function addBlock(label: string): SchemaEdit {
  added += 1;
  return { op: 'add', id: `own-${Date.now().toString(36)}-${added}`, label };
}

function applyEdit(blocks: readonly SchemaBlock[], edit: SchemaEdit): SchemaBlock[] {
  const index = blocks.findIndex((block) => block.id === edit.id);
  if (edit.op === 'add')
    return index < 0 ? [...blocks, { id: edit.id, label: edit.label }] : [...blocks];
  if (index < 0) return [...blocks];
  if (edit.op === 'rename') {
    return blocks.map((block) => (block.id === edit.id ? { ...block, label: edit.label } : block));
  }
  if (edit.op === 'remove') return blocks.filter((block) => block.id !== edit.id);
  const target = index + edit.by;
  if (target < 0 || target >= blocks.length) return [...blocks];
  const next = [...blocks];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

/** Блоки схемы: из ответа, затем правки кандидата по порядку. */
export function schemaBlocks(answer: string, edits: readonly SchemaEdit[]): SchemaBlock[] {
  const fromAnswer = (extractSystemDesignSchema(answer)?.nodes ?? []).map(({ id, label }) => ({
    id,
    label,
  }));
  return edits.reduce<SchemaBlock[]>(applyEdit, fromAnswer);
}

export interface SchemaToSave {
  readonly nodes: readonly {
    readonly id: string;
    readonly label: string;
    readonly kind: SchemaNodeKind;
  }[];
  readonly links: readonly {
    readonly from: string;
    readonly to: string;
    readonly label?: string;
  }[];
}

/** Схема целиком для сервера: блоки в порядке кандидата, связи из ответа между оставшимися. */
export function schemaToSave(answer: string, blocks: readonly SchemaBlock[]): SchemaToSave {
  const extracted: SystemDesignSchema | null = extractSystemDesignSchema(answer);
  const kindOf = new Map(extracted?.nodes.map((node) => [node.id, node.kind]) ?? []);
  const ids = new Set(blocks.map((block) => block.id));
  return {
    nodes: blocks.map((block) => ({ ...block, kind: kindOf.get(block.id) ?? 'service' })),
    links: (extracted?.links ?? [])
      .filter((link) => ids.has(link.from) && ids.has(link.to))
      .map(({ from, to, label }) => (label ? { from, to, label } : { from, to })),
  };
}

/* ---------- Разбор ---------- */

export interface ReviewEvaluation {
  readonly criteria: Readonly<
    Record<string, { readonly points: 0 | 1 | 2; readonly reason: string; readonly quote?: string }>
  >;
}

export interface ReviewRow {
  readonly key: string;
  readonly title: string;
  readonly sub: string;
  readonly quote: string | null;
  readonly tag: string;
  readonly ok: boolean;
}

const REVIEW_TAG = [t('не хватило'), t('частично'), t('прозвучало')] as const;

export function reviewRows(evaluation: ReviewEvaluation, kind?: TrainingCase): ReviewRow[] {
  return criteriaOf(kind).flatMap(([key, title]) => {
    const criterion = evaluation.criteria[key];
    if (!criterion) return [];
    return [
      {
        key,
        title,
        sub: criterion.reason,
        quote: criterion.quote ? t('Из ответа: «{shortQuote}»', { shortQuote: shortQuote(criterion.quote) }) : null,
        tag: REVIEW_TAG[criterion.points],
        ok: criterion.points === 2,
      },
    ];
  });
}

/** «Четыре критерия: два закрыты, два — не полностью». */
export function reviewTitle(evaluation: ReviewEvaluation): string {
  const rows = reviewRows(evaluation);
  const closed = rows.filter((row) => row.ok).length;
  const open = rows.length - closed;
  const counts = { total: rows.length, closed, open };
  if (open === 0) {
    return t('{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все закрыты', counts);
  }
  if (closed === 0) {
    return t('{total, plural, =4 {Четыре критерия} other {Критериев: #}}: все — не полностью', counts);
  }
  return t(
    '{total, plural, =4 {Четыре критерия} other {Критериев: #}}: {closed, plural, =1 {один закрыт} =2 {два закрыты} =3 {три закрыты} other {# закрыты}}, {open, plural, =1 {один} =2 {два} =3 {три} other {#}} — не полностью',
    counts,
  );
}

/** «Пять блоков» над схемой разбора. */
export function blockCountTitle(count: number): string {
  return t(
    '{count, plural, =1 {Один блок} =2 {Два блока} =3 {Три блока} =4 {Четыре блока} =5 {Пять блоков} =6 {Шесть блоков} =7 {Семь блоков} =8 {Восемь блоков} =9 {Девять блоков} =10 {Десять блоков} one {# блок} few {# блока} many {# блоков} other {# блока}}',
    { count },
  );
}
