import { shownCertifications } from './resumeCertifications';
import type {
  ResumeAssertion,
  ResumeExperience,
  ResumeDocument,
  TargetedResumeSlice,
} from './resumeStudioTypes';
import { bulletStrength, isResultBullet } from './resumeResult';
import { withoutRepeats } from './resumeRepeats';
import { provenBy, relevanceScore, withProofOf, type ResumeRelevance } from './resumeRelevance';
import type { TargetedResumeTrim, TargetedResumeVolume } from './resumeTargetedVolume';

/** Лист файла «Строгий»: DejaVu Serif 10,5 pt на A4 с полями 54 pt (`templateStyle`). */
const COLUMNS = 78;
const PAGE_LINES = 50;
const MAX_PAGES = 2;
/** Оценка считает строки с запасом: на двух листах A4 и Letter их помещается на столько больше. */
const SPARE_LINES = 2;
const HEAD_LINES = 4;
const SECTION_LINES = 2.4;
const PLACE_LINES = 2.4;
const ENTRY_LINES = 2;
const RECENT_PLACES = 3;
const MAX_RECENT_BULLETS = 4;
const KEPT_RESULTS = 3;
const RECENT_BULLETS = 2;
const OLDER_BULLETS = 1;

/** Помещается ли резюме в файл на двух листах по настоящей раскладке. */
export interface SheetFit {
  /** В самом плотном шаблоне: по нему идёт подбор. */
  readonly densest: (document: ResumeDocument) => boolean;
  /** Во всех шаблонах: им проверяется итог. */
  readonly all: (document: ResumeDocument) => boolean;
}

/** Помещается ли документ на два листа: по настоящей раскладке или по оценке строк. */
export type SheetCheck = (document: ResumeDocument) => boolean;

/** Сколько пунктов места отбор не трогает. */
type BulletFloor = (place: ResumeExperience, order: number) => number;

const placeFloor: BulletFloor = (_place, order) => (order < RECENT_PLACES ? RECENT_BULLETS : OLDER_BULLETS);

/**
 * B964: сначала до трёх пунктов держит любое место с измеримыми результатами, затем уступают и они.
 * У трёх последних мест остаётся не меньше двух пунктов, у прежних — один.
 */
const KEPT_FLOORS: readonly BulletFloor[] = [
  (place, order) =>
    Math.max(placeFloor(place, order), Math.min(KEPT_RESULTS, place.bullets.filter(isResultBullet).length)),
  placeFloor,
];

interface SelectionRule {
  readonly floors: readonly BulletFloor[];
  /** Вернуть строку, которая подтверждает обязательное требование, если под неё есть место. */
  readonly showsMustHaves: boolean;
  /** Факт, записанный у двух параллельных мест, показать один раз. */
  readonly dropsRepeats: boolean;
  /** Лишние проекты уступают раньше измеримых результатов (B990). */
  readonly projectsYield?: boolean;
}

/** Отбор B964: по нему узнаётся резюме, одобренное до B990. */
export const KEEP_RESULTS: SelectionRule = { floors: KEPT_FLOORS, showsMustHaves: true, dropsRepeats: true };

/** Нынешний отбор. */
export const RESULTS_OVER_PROJECTS: SelectionRule = { ...KEEP_RESULTS, projectsYield: true };

/** Отбор до B964: по нему узнаётся резюме, которое кандидат уже одобрил. */
export const RECENT_FIRST: SelectionRule = {
  floors: [(_place, order) => (order < RECENT_PLACES ? 3 : 1)],
  showsMustHaves: false,
  dropsRepeats: false,
};

/** Столько остаётся в разделе, когда он уступает место пунктам опыта. */
const MIN_SKILLS = 8;
const MIN_CERTIFICATES = 2;
/** Больше любой суммы совпадений: результат всегда важнее. */
const RESULT_WEIGHT = 1000;
/** Количество без изменения решает только при равном совпадении. */
const COUNT_WEIGHT = 0.25;
const REASON = 'В пункте меньше всего совпадений с требованиями вакансии.';
const REPEAT_REASON = 'Этот же факт записан у более свежего места.';

const wrapped = (text: string): number =>
  text
    .split('\n')
    // Короткая строка в любом случае одна: знаки считаются только у длинных.
    .reduce((sum, line) => sum + (line.length <= COLUMNS ? 1 : Math.ceil([...line].length / COLUMNS)), 0);

/** Подбор меряет одни и те же пункты на каждом шаге: строки пункта считаются один раз. */
const bulletLines = new WeakMap<ResumeAssertion, number>();

function linesOf(bullet: ResumeAssertion): number {
  const known = bulletLines.get(bullet);
  if (known !== undefined) return known;
  const lines = wrapped(bullet.value);
  bulletLines.set(bullet, lines);
  return lines;
}

const section = (lines: readonly string[]): number =>
  lines.length === 0 ? 0 : SECTION_LINES + lines.reduce((sum, line) => sum + wrapped(line), 0);

function measure(document: ResumeDocument): { readonly lines: number; readonly pages: number } {
  const places = document.experience.reduce(
    (sum, place) =>
      sum +
      PLACE_LINES +
      (place.description ? wrapped(place.description.value) : 0) +
      place.bullets.reduce((total, bullet) => total + linesOf(bullet), 0),
    document.experience.length > 0 ? SECTION_LINES : 0,
  );
  const education =
    document.education.length > 0 ? SECTION_LINES + document.education.length * ENTRY_LINES : 0;
  const skills = (document.skills ?? []).map((item) => item.name).join(', ');
  const lines =
    HEAD_LINES +
    places +
    education +
    section(document.about ? [document.about] : []) +
    section(skills ? [skills] : []) +
    (document.languages.length > 0 ? section(['']) : 0) +
    section((document.certifications ?? []).map((item) => item.name)) +
    section((document.courses ?? []).map((item) => [item.name, item.provider].join(', '))) +
    section(
      (document.projects ?? []).map(
        (item) => `${item.name.value}. ${item.description?.value ?? ''}`,
      ),
    );
  return { lines: Math.ceil(lines), pages: Math.max(1, Math.ceil(lines / PAGE_LINES)) };
}

/** Помещается ли документ на два листа. */
export const fitsSheet: SheetCheck = (document) =>
  measure(document).lines <= MAX_PAGES * PAGE_LINES + SPARE_LINES;

/** Объём документа, состав которого уже выбран. */
export function sheetVolume(slice: TargetedResumeSlice, document: ResumeDocument, fits: SheetCheck = fitsSheet): TargetedResumeVolume {
  const { lines, pages } = measure(document);
  return volumeOf(slice, document, { lines, pages: realPages(pages, fits(document)) }, []);
}

/** Последняя строка раздела, которая вакансии не отвечает, если раздел ещё может уступить. */
function weakest<T>(
  items: readonly T[] | undefined,
  min: number,
  score: (item: T) => number,
): number {
  if (!items || items.length <= min) return -1;
  return items.reduce((found, item, index) => (score(item) === 0 ? index : found), -1);
}

const without = <T>(items: readonly T[] | undefined, at: number): T[] =>
  (items ?? []).filter((_, index) => index !== at);

/** Документ с одной уступкой другого раздела; уступать нечего — `null`. */
function yieldSection(document: ResumeDocument, relevance: ResumeRelevance): ResumeDocument | null {
  const score = (text: string) => relevanceScore(relevance, text);
  const course = weakest(document.courses, 0, (item) => score(item.name));
  if (course >= 0) return { ...document, courses: without(document.courses, course) };
  const project = weakest(document.projects, 0, (item) =>
    score(`${item.name.value} ${item.description?.value ?? ''}`),
  );
  if (project >= 0) return { ...document, projects: without(document.projects, project) };
  const skill = weakest(document.skills, MIN_SKILLS, (item) => score(item.name));
  if (skill >= 0) return { ...document, skills: without(document.skills, skill) };
  const certificates = document.certifications ?? [];
  if (certificates.length > MIN_CERTIFICATES) {
    return { ...document, certifications: certificates.slice(0, -1) };
  }
  return null;
}

const ranks = new WeakMap<ResumeRelevance, WeakMap<ResumeAssertion, number>>();

/** Сначала измеримые результаты, среди равных — отвечающие вакансии. */
export function rankOf(bullet: ResumeAssertion, relevance: ResumeRelevance): number {
  const known = ranks.get(relevance) ?? new WeakMap<ResumeAssertion, number>();
  ranks.set(relevance, known);
  const strength = bulletStrength(bullet);
  const rank =
    known.get(bullet) ??
    (strength >= 2 ? strength * RESULT_WEIGHT : strength * COUNT_WEIGHT) +
      relevanceScore(relevance, bullet.value, bullet.memoryId);
  known.set(bullet, rank);
  return rank;
}

/** Сильнейшие пункты места в прежнем порядке. */
function strongest(place: ResumeExperience, relevance: ResumeRelevance): ResumeExperience {
  const kept = new Set(
    [...place.bullets]
      .sort((left, right) => rankOf(right, relevance) - rankOf(left, relevance))
      .slice(0, MAX_RECENT_BULLETS),
  );
  return { ...place, bullets: place.bullets.filter((bullet) => kept.has(bullet)) };
}

interface Weak {
  readonly place: ResumeExperience;
  readonly index: number;
  readonly score: number;
}

/** Наименее подходящий пункт всех мест; при равенстве — у более старого места, ближе к концу. */
function weakestBullet(document: ResumeDocument, relevance: ResumeRelevance, floor: BulletFloor): Weak | null {
  const all = document.experience.flatMap((place, order): Weak[] => {
    if (place.bullets.length <= floor(place, order)) return [];
    return place.bullets.map((bullet, index) => ({
      place,
      index,
      score: rankOf(bullet, relevance),
    }));
  });
  return all.reduce<Weak | null>(
    (found, item) => (!found || item.score <= found.score ? item : found),
    null,
  );
}

function withoutBullet(document: ResumeDocument, { place, index }: Weak): ResumeDocument {
  const experience = document.experience.map((item) =>
    item === place ? { ...item, bullets: without(place.bullets, index) } : item,
  );
  return { ...document, experience };
}

function firstWeak(document: ResumeDocument, relevance: ResumeRelevance, floors: readonly BulletFloor[]): Weak | null {
  for (const floor of floors) {
    const weak = weakestBullet(document, relevance, floor);
    if (weak) return weak;
  }
  return null;
}

function withShownCertificates(
  document: ResumeDocument,
  relevance: ResumeRelevance,
  now: Date,
): ResumeDocument {
  if (!document.certifications) return document;
  return {
    ...document,
    certifications: shownCertifications(document.certifications, relevance, now),
  };
}

const trimOf = (place: ResumeExperience, bullet: ResumeAssertion, reason = REASON): TargetedResumeTrim => ({
  id: `bullet:${place.id}:${bullet.memoryId}`,
  kind: 'bullet',
  label: bullet.value,
  reason,
});

/** Строка, которую отбор убрал, снова на своём месте среди пунктов. */
function restored(source: ResumeDocument, document: ResumeDocument, bullet: ResumeAssertion): ResumeDocument {
  const experience = document.experience.map((place) => {
    const own = source.experience.find(({ id }) => id === place.id)?.bullets ?? [];
    if (!own.includes(bullet)) return place;
    const kept = new Set([...place.bullets, bullet]);
    return { ...place, bullets: own.filter((item) => kept.has(item)) };
  });
  return { ...document, experience };
}

/**
 * B964: обязательное требование, которого не видно ни в одном пункте, возвращает подтверждающую его
 * строку профиля, пока лист помещается на двух страницах. Другие пункты ради неё не уходят.
 */
function withMustHaves(source: ResumeDocument, fitted: ResumeDocument, relevance: ResumeRelevance): ResumeDocument {
  const proofs = (bullet: ResumeAssertion) => provenBy(relevance, bullet.value, bullet.memoryId);
  return relevance.mustHaves.reduce((document, requirement) => {
    const shown = bulletsOf(document);
    if (shown.some((bullet) => proofs(bullet).has(requirement))) return document;
    const candidates = bulletsOf(source)
      .filter((bullet) => proofs(bullet).has(requirement))
      .sort((left, right) => rankOf(right, relevance) - rankOf(left, relevance));
    const fits = candidates
      .map((bullet) => restored(source, document, bullet))
      .find((next) => measure(next).lines <= MAX_PAGES * PAGE_LINES + SPARE_LINES);
    return fits ?? document;
  }, fitted);
}

/** Факт, чей повтор убран, не пропадает совсем: отвечает вакансии и помещается — возвращается. */
function withTold(source: ResumeDocument, fitted: ResumeDocument, kept: readonly ResumeAssertion[], relevance: ResumeRelevance): ResumeDocument {
  return kept
    .filter((bullet) => relevanceScore(relevance, bullet.value, bullet.memoryId) > 0)
    .reduce((document, bullet) => {
      const next = restored(source, document, bullet);
      return measure(next).lines <= MAX_PAGES * PAGE_LINES + SPARE_LINES ? next : document;
    }, fitted);
}

const bulletsOf = (document: ResumeDocument) => document.experience.flatMap((place) => place.bullets);

/** Убранные пункты, которые отвечают вакансии: сначала незакрытые обязательные требования, затем результаты. */
function answering(source: ResumeDocument, document: ResumeDocument, relevance: ResumeRelevance): ResumeAssertion[] {
  const shown = bulletsOf(document);
  const covered = new Set(shown.flatMap((bullet) => [...provenBy(relevance, bullet.value, bullet.memoryId)]));
  const closes = (bullet: ResumeAssertion) =>
    Number([...provenBy(relevance, bullet.value, bullet.memoryId)].some((need) => !covered.has(need)));
  const better = (left: ResumeAssertion, right: ResumeAssertion) =>
    closes(right) - closes(left) || rankOf(right, relevance) - rankOf(left, relevance);
  return source.experience
    .flatMap((place, order) => {
      const room = MAX_RECENT_BULLETS - (document.experience[order]?.bullets.length ?? 0);
      return place.bullets
        .filter((bullet) => !shown.includes(bullet) && relevanceScore(relevance, bullet.value, bullet.memoryId) > 0)
        .sort(better)
        .slice(0, Math.max(0, room));
    })
    .sort(better);
}

/**
 * Предел двух листов по настоящей раскладке файла. Оценка строк осторожнее её: на оставшееся место
 * возвращаются пункты, которые отвечают вакансии, а не любые. Не поместилось — уступают разделы, затем слабейший пункт.
 */
function onRealSheet(
  source: ResumeDocument,
  document: ResumeDocument,
  relevance: ResumeRelevance,
  floors: readonly BulletFloor[],
  fits: SheetFit,
): ResumeDocument {
  if (!fits.all(document)) {
    const less = yieldSection(document, relevance);
    const weak = less ? null : firstWeak(document, relevance, floors);
    const next = less ?? (weak ? withoutBullet(document, weak) : null);
    return next ? onRealSheet(source, next, relevance, floors, fits) : document;
  }
  const queue = answering(source, document, relevance);
  const build = (bullets: readonly ResumeAssertion[]) =>
    bullets.reduce((next, bullet) => restored(source, next, bullet), document);
  const filled = longest(queue, build, fits.densest);
  if (!filled || fits.all(filled)) return filled ?? document;
  return longest(queue, build, fits.all) ?? document;
}

/** Самое длинное начало очереди, с которым документ ещё помещается. */
function longest(
  queue: readonly ResumeAssertion[],
  build: (bullets: readonly ResumeAssertion[]) => ResumeDocument,
  fits: (document: ResumeDocument) => boolean,
): ResumeDocument | null {
  let best: ResumeDocument | null = null;
  let low = 0;
  let high = queue.length;
  while (low < high) {
    const count = Math.ceil((low + high) / 2);
    const next = build(queue.slice(0, count));
    if (fits(next)) {
      best = next;
      low = count;
    } else high = count - 1;
  }
  return best;
}

const resultsIn = ({ document }: Pick<TargetedResumeVolume, 'document'>): number =>
  bulletsOf(document).filter(isResultBullet).length;

/** Проекты, которые вакансии подходят больше других, в прежнем порядке. */
function bestProjects(slice: TargetedResumeSlice, relevance: ResumeRelevance, count: number): TargetedResumeSlice {
  const projects = slice.document.projects ?? [];
  const score = ({ name, description }: (typeof projects)[number]) =>
    relevanceScore(relevance, `${name.value} ${description?.value ?? ''}`);
  const kept = new Set([...projects].sort((left, right) => score(right) - score(left)).slice(0, count));
  return { ...slice, document: { ...slice.document, projects: projects.filter((project) => kept.has(project)) } };
}

/**
 * Версия под вакансию на двух страницах: остаются пункты, отвечающие её требованиям, дословно.
 * B990: результат, который не поместился, занимает место лишнего проекта; самый подходящий проект остаётся.
 */
export function fitVacancyResume(
  slice: TargetedResumeSlice,
  asked: ResumeRelevance,
  now: Date = new Date(),
  rule: SelectionRule = RESULTS_OVER_PROJECTS,
  fits?: SheetFit,
): TargetedResumeVolume {
  const fitted = (count: number) => fitSelected(bestProjects(slice, asked, count), asked, now, rule, fits);
  const all = fitSelected(slice, asked, now, rule, fits);
  const shown = all.document.projects?.length ?? 0;
  if (!rule.projectsYield || shown < 2 || resultsIn(all) === resultsIn(slice)) return all;
  // Чем меньше проектов, тем больше места: ищем наибольшее их число, при котором результатов больше всего.
  let best = fitted(1);
  if (resultsIn(best) <= resultsIn(all)) return all;
  for (let low = 2, high = shown - 1; low <= high; ) {
    const count = Math.ceil((low + high) / 2);
    const next = fitted(count);
    if (resultsIn(next) >= resultsIn(best)) {
      best = next;
      low = count + 1;
    } else high = count - 1;
  }
  return best;
}

function fitSelected(
  slice: TargetedResumeSlice,
  asked: ResumeRelevance,
  now: Date,
  rule: SelectionRule,
  fits: SheetFit | undefined,
): TargetedResumeVolume {
  const { document: source, repeats } = rule.dropsRepeats ? withoutRepeats(slice.document) : { document: slice.document, repeats: [] };
  const relevance = withProofOf(asked, repeats);
  const trimmed: TargetedResumeTrim[] = slice.document.experience.flatMap((place, order) =>
    place.bullets
      .filter((bullet) => !source.experience[order]!.bullets.includes(bullet))
      .map((bullet) => trimOf(place, bullet, REPEAT_REASON)),
  );
  let document = withShownCertificates(source, relevance, now);
  let size = measure(document);
  if (size.pages > MAX_PAGES) {
    const experience = document.experience.map((place, order) =>
      order < RECENT_PLACES ? strongest(place, relevance) : place,
    );
    for (const [order, place] of document.experience.entries()) {
      const dropped = place.bullets.filter((item) => !experience[order]!.bullets.includes(item));
      trimmed.push(...dropped.map((item) => trimOf(place, item)));
    }
    document = { ...document, experience };
    size = measure(document);
  }
  while (size.pages > MAX_PAGES) {
    const less = yieldSection(document, relevance);
    const weak = less ? null : firstWeak(document, relevance, rule.floors);
    if (!less && !weak) break;
    if (weak) {
      trimmed.push(trimOf(weak.place, weak.place.bullets[weak.index]!));
      document = withoutBullet(document, weak);
    } else if (less) document = less;
    size = measure(document);
  }
  const told = !rule.showsMustHaves || trimmed.length === 0
    ? document
    : withTold(source, withMustHaves(source, document, relevance), repeats.map(({ kept }) => kept), relevance);
  const shown = fits ? onRealSheet(source, told, relevance, rule.floors, fits) : told;
  const pages = fits ? realPages(size.pages, fits.all(shown)) : size.pages;
  if (shown === document) return volumeOf(slice, document, { ...size, pages }, trimmed);
  const { lines } = measure(shown);
  return volumeOf(slice, shown, { lines, pages }, trimsOf(slice.document, source, shown, trimmed));
}

/** Страниц в файле: оценка уточняется настоящей раскладкой в обе стороны. */
const realPages = (estimated: number, fits: boolean): number =>
  fits ? Math.min(estimated, MAX_PAGES) : Math.max(estimated, MAX_PAGES + 1);

/** Что ушло из профиля в итоге: прежние строки в прежнем порядке, затем уступившие настоящему листу. */
function trimsOf(
  own: ResumeDocument,
  source: ResumeDocument,
  shown: ResumeDocument,
  trimmed: readonly TargetedResumeTrim[],
): TargetedResumeTrim[] {
  const kept = new Set(bulletsOf(shown));
  const unique = new Set(bulletsOf(source));
  const gone = own.experience.flatMap((place) =>
    place.bullets
      .filter((bullet) => !kept.has(bullet))
      .map((bullet) => trimOf(place, bullet, unique.has(bullet) ? REASON : REPEAT_REASON)),
  );
  const known = new Set(trimmed.map(({ id }) => id));
  const left = new Set(gone.map(({ id }) => id));
  return [...trimmed.filter(({ id }) => left.has(id)), ...gone.filter(({ id }) => !known.has(id))];
}

function volumeOf(
  slice: TargetedResumeSlice,
  document: ResumeDocument,
  { lines, pages }: { readonly lines: number; readonly pages: number },
  trimmed: readonly TargetedResumeTrim[],
): TargetedResumeVolume {
  const idsOf = (has: boolean) =>
    document.experience.filter((role) => role.bullets.length > 0 === has).map((role) => role.id);
  return {
    ...slice,
    document: { ...document, length: { lines, pages, linesPerPage: PAGE_LINES } },
    detailedExperienceIds: idsOf(true),
    compressedExperienceIds: idsOf(false),
    highlightedProjectIds: (document.projects ?? []).map((project) => project.id),
    estimatedPages: pages,
    pages,
    trimmed,
    warning:
      pages > MAX_PAGES
        ? `После отбора нерелевантных пунктов целевое резюме занимает ${pages} стр. Сократите его вручную.`
        : null,
  };
}
