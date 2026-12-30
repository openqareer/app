/** Функции, после которых «Growth» — приписка к должности, а не маркетинг. */
const NAMED_FUNCTION =
  /\b(?:ai|artificial intelligence|technology|tech|strategy|operations|product|engineering|transformation)\b/iu;
const GROWTH = /\bgrowth\b/giu;
/** «Head of Growth», «VP Growth»: рост и есть должность, что бы ни стояло раньше. */
const GROWTH_IS_THE_JOB =
  /\b(?:head|director|vp|vice president|chief|lead)(?:\s+of\s+|[\s,]+)growth\b/iu;

/**
 * B941: «AI Strategy and Growth», «Operations & Growth» — функция названа первой, «Growth» её не
 * перекрывает. «Head of Growth», «Growth Operations» и явный маркетинг остаются как есть.
 */
export function withoutTrailingGrowth(title: string, roleFunctions: readonly string[]): string {
  if (roleFunctions.includes('marketing')) return title;
  const growth = title.search(GROWTH);
  const named = title.search(NAMED_FUNCTION);
  if (growth < 0 || named < 0 || named > growth || GROWTH_IS_THE_JOB.test(title)) return title;
  return title.replace(GROWTH, ' ');
}
