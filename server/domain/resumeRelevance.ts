import type { VacancyFitView } from '../../shared/vacancyFit';
import { termAppears } from './requirementTerm';

/** Что вакансия требует и какие слова профиля это подтвердили в разборе процента (B785). */
export interface ResumeRelevance {
  readonly requirements: readonly string[];
  readonly evidence: readonly {
    readonly requirement: string;
    readonly factId: string;
    readonly quote: string;
    readonly weight: number;
  }[];
  /** Обязательные требования, которые профиль подтверждает целиком (B964). */
  readonly mustHaves: readonly string[];
  /** Короткое название требования, как на карточке вакансии: номер → слова (B990). */
  readonly labels?: Readonly<Record<string, string>>;
}

const MATCHED = 3;
const PARTIAL = 2;
const TERM = 2;
const WORD = 0.5;
const STEM = 6;
const MIN_WORD = 4;
const MIN_QUOTE = 12;
const COMMON =
  /^(?:with|from|that|this|have|will|your|years?|experience|proven|strong|ability|able|including|across|working|track|record|deep|skills?|role|опыт\p{L}*|работ\p{L}*|знани\p{L}*|умени\p{L}*|навык\p{L}*|года?|лет)$/iu;

const normal = (text: string): string => text.toLowerCase().replace(/\s+/gu, ' ').trim();

const stems = (text: string): ReadonlySet<string> =>
  new Set(
    (normal(text).match(/[\p{L}\p{N}]+/gu) ?? [])
      .filter((word) => word.length >= MIN_WORD && !COMMON.test(word))
      .map((word) => word.slice(0, STEM)),
  );

/** Готовый разбор процента; разбора нет — требования текста или навыки вакансии. */
export function relevanceOf(
  view: Pick<VacancyFitView, 'requirements' | 'result'> | null,
  skills: readonly string[],
): ResumeRelevance {
  const texts = (view?.requirements ?? []).map((item) => item.text);
  const evidence = (view?.result?.assessments ?? []).flatMap((item) =>
    item.status === 'matched' || item.status === 'partial'
      ? item.evidence.map(({ factId, quote }) => ({
          requirement: item.requirementId,
          factId,
          quote: normal(quote),
          weight: item.status === 'matched' ? MATCHED : PARTIAL,
        }))
      : [],
  );
  const required = new Set(
    (view?.requirements ?? [])
      .filter((item) => item.hard || item.importance === 'critical')
      .map((item) => item.id),
  );
  const mustHaves = (view?.result?.assessments ?? [])
    .filter((item) => item.status === 'matched' && required.has(item.requirementId))
    .map((item) => item.requirementId);
  const labels = Object.fromEntries((view?.requirements ?? []).map((item) => [item.id, item.label ?? item.text]));
  return { requirements: [...new Set([...texts, ...skills])], evidence, mustHaves, labels };
}

/** Цитата разбора — из этого пункта: строка профиля хранит все пункты места вместе. */
function quoted(text: string, quote: string): boolean {
  return (
    quote.length >= MIN_QUOTE &&
    (text.includes(quote) || (quote.includes(text) && text.length >= MIN_QUOTE))
  );
}

interface Line {
  readonly value: string;
  readonly memoryId: string;
}

const proofs = new WeakMap<ResumeRelevance, Map<string, ReadonlySet<string>>>();

/** Требования, которые подтверждает эта строка: по её факту или дословной цитате. Считается один раз. */
export function provenBy(
  relevance: ResumeRelevance,
  text: string,
  memoryId?: string,
): ReadonlySet<string> {
  const known = proofs.get(relevance) ?? new Map<string, ReadonlySet<string>>();
  proofs.set(relevance, known);
  const key = `${memoryId ?? ''}\u0000${text}`;
  const proven = known.get(key) ?? findProofs(relevance, text, memoryId);
  known.set(key, proven);
  return proven;
}

function findProofs(relevance: ResumeRelevance, text: string, memoryId?: string): ReadonlySet<string> {
  const own = normal(text);
  return new Set(
    relevance.evidence
      .filter(({ factId, quote }) => factId === memoryId || quoted(own, quote))
      .map(({ requirement }) => requirement),
  );
}

/** Требование, которое разбор подтвердил этой строкой; сначала закрытое целиком (B990). */
export function provenRequirement(relevance: ResumeRelevance, { value, memoryId }: Line): string | null {
  const proven = provenBy(relevance, value, memoryId);
  const best = [...relevance.evidence]
    .sort((left, right) => right.weight - left.weight)
    .find(({ requirement }) => proven.has(requirement));
  return (best && relevance.labels?.[best.requirement]) ?? null;
}

/** Строка повторяет другую: доказательства повтора относятся и к той, что осталась (B964). */
export function withProofOf(
  relevance: ResumeRelevance,
  repeats: readonly { readonly gone: Line; readonly kept: Line }[],
): ResumeRelevance {
  const moved = repeats.flatMap(({ gone, kept }) => {
    const proven = provenBy(relevance, gone.value, gone.memoryId);
    return relevance.evidence
      .filter(({ requirement }) => proven.has(requirement))
      .map((item) => ({ ...item, factId: kept.memoryId, quote: normal(kept.value) }));
  });
  return moved.length > 0
    ? { ...relevance, evidence: [...relevance.evidence, ...moved] }
    : relevance;
}

/** Подгонка под две страницы сравнивает все строки на каждом шаге: оценка строки считается один раз. */
const scores = new WeakMap<ResumeRelevance, Map<string, number>>();

/** Насколько строка резюме отвечает вакансии; 0 — ничем. */
export function relevanceScore(
  relevance: ResumeRelevance,
  text: string,
  memoryId?: string,
): number {
  const known = scores.get(relevance) ?? new Map<string, number>();
  scores.set(relevance, known);
  const key = `${memoryId ?? ''}\u0000${text}`;
  const score = known.get(key) ?? countScore(relevance, text, memoryId);
  known.set(key, score);
  return score;
}

function countScore(relevance: ResumeRelevance, text: string, memoryId?: string): number {
  const own = normal(text);
  const byRequirement = new Map<string, number>();
  for (const { requirement, factId, quote, weight } of relevance.evidence) {
    if (factId !== memoryId && !quoted(own, quote)) continue;
    byRequirement.set(requirement, Math.max(byRequirement.get(requirement) ?? 0, weight));
  }
  const proven = [...byRequirement.values()].reduce((sum, weight) => sum + weight, 0);
  const words = stems(text);
  const told = relevance.requirements.reduce((sum, requirement) => {
    if (termAppears(requirement, text)) return sum + TERM;
    const shared = [...stems(requirement)].filter((stem) => words.has(stem)).length;
    return sum + (shared >= 2 ? WORD * Math.min(shared, 4) : 0);
  }, 0);
  return proven + told;
}
