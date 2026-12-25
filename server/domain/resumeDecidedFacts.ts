import { createHash } from 'node:crypto';
import type { ResumeDraft, ResumeExperienceInput } from './resumeDraft';
import type { ResumeImportEvidence } from './resumeImport';
import { insideText, matchKey, nameKey, sameName, yearOf } from './resumeGroundingText';
import { savedBackToFront } from './resumeSwappedPlace';

/**
 * Что человек уже решил в профиле (подтвердил, исправил, отклонил), то новое чтение файла
 * — правила или модель — не меняет, не удваивает и не возвращает.
 */

export interface PlannedEntry {
  readonly memoryId: string;
  readonly domain: ResumeImportEvidence['domain'];
  readonly statement: string;
}

export interface ImportPlanPart {
  readonly entries: readonly PlannedEntry[];
  readonly draft: ResumeDraft;
}

export interface KnownFact {
  readonly domain: string;
  readonly statement: string;
  readonly status: string;
  /** Площадка, с которой пришёл факт. */
  readonly platform?: string;
}

export interface DecisionContext {
  /** Черновик в базе перед этой записью. */
  readonly previous: ResumeDraft | undefined;
  /** Факты профиля, кроме отклонённых. */
  readonly facts: ReadonlyMap<string, KnownFact>;
  /** Отпечатки текстов отклонённых фактов. */
  readonly rejectedDigests: ReadonlySet<string>;
  /** Факты плана, чья запись стоит в профиле: снятый факт с тем же текстом их не отсекает. */
  readonly standingIds?: ReadonlySet<string>;
  /** Отпечатки прежних текстов исправленных фактов: то, что человек переписал. */
  readonly earlierDigests: ReadonlyMap<string, ReadonlySet<string>>;
  /**
   * Уточнение моделью: подтверждённое, которого модель не назвала, остаётся. У обычной загрузки
   * файла это «замена профиля»: чего нет в новом чтении, того нет и в черновике.
   */
  readonly keepAbsent: boolean;
}

export function textDigest(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

const DECIDED = new Set(['confirmed', 'corrected']);
const MIN_WORDS_INSIDE = 3;

interface EvidenceEntry {
  readonly evidenceMemoryId?: string;
}

const humanFields = (place: ResumeExperienceInput) => ({
  ...(place.teamSize !== undefined ? { teamSize: place.teamSize } : {}),
  ...(place.teamSizeDeclined !== undefined ? { teamSizeDeclined: place.teamSizeDeclined } : {}),
  ...(place.employerRealName !== undefined ? { employerRealName: place.employerRealName } : {}),
  ...(place.employerNameMemoryId !== undefined ? { employerNameMemoryId: place.employerNameMemoryId } : {}),
  ...(place.employerMaskKept !== undefined ? { employerMaskKept: place.employerMaskKept } : {}),
});

/** Каждое слово короткого текста стоит и в длинном: «вуз, 1993» и «вуз, факультет, 1993». */
function wordsInside(short: string, long: string): boolean {
  const words = new Set(matchKey(long).trim().split(' '));
  return matchKey(short).trim().split(' ').every((word) => words.has(word));
}

const compatibleYears = (a: string | undefined, b: string | undefined) =>
  a === undefined || b === undefined || a === b;

export function applyHumanDecisions(plan: ImportPlanPart, context: DecisionContext): ImportPlanPart {
  const rejected = new Set(
    plan.entries
      .filter(
        (entry) =>
          context.rejectedDigests.has(textDigest(entry.statement)) && !context.standingIds?.has(entry.memoryId),
      )
      .map((entry) => entry.memoryId),
  );
  const cleaned = rejected.size === 0 ? plan : withoutIds(plan, rejected);
  if (!context.previous) return cleaned;
  return new Pinning(cleaned, context.previous, context).run();
}

class Pinning {
  private readonly planned: ReadonlyMap<string, PlannedEntry>;
  private readonly orphans = new Set<string>();

  constructor(
    private readonly plan: ImportPlanPart,
    private readonly previous: ResumeDraft,
    private readonly context: DecisionContext,
  ) {
    this.planned = new Map(plan.entries.map((entry) => [entry.memoryId, entry]));
  }

  run(): ImportPlanPart {
    const { draft } = this.plan;
    const optional = {
      skills: this.pinList(draft.skills, this.previous.skills),
      courses: this.pinList(draft.courses, this.previous.courses),
      tests: this.pinList(draft.tests, this.previous.tests),
      recommendations: this.pinList(draft.recommendations, this.previous.recommendations),
      certifications: this.pinList(draft.certifications, this.previous.certifications),
      projects: this.pinList(draft.projects, this.previous.projects),
      achievements: this.pinList(draft.achievements, this.previous.achievements),
    };
    const pinned: ResumeDraft = {
      ...draft,
      experience: this.pinExperience(),
      education: this.pinList(draft.education, this.previous.education) ?? [],
      languages: this.pinList(draft.languages, this.previous.languages) ?? [],
      ...present(optional),
    };
    // Осиротевшие записи плана известны только после сборки черновика.
    return { entries: this.plan.entries.filter((entry) => !this.orphans.has(entry.memoryId)), draft: pinned };
  }

  private decided(id: string | undefined): id is string {
    return id !== undefined && DECIDED.has(this.context.facts.get(id)?.status ?? '');
  }

  private statementOf(id: string): string | undefined {
    return this.planned.get(id)?.statement ?? this.context.facts.get(id)?.statement;
  }

  /**
   * Старая запись человека и новая запись плана — один и тот же текст, сказанный иначе.
   * Пункт места сравнивается строже (сплошное вхождение), запись списка (вуз, курс, язык) — по словам.
   */
  private sameText(oldId: string, newId: string, loose = false): boolean {
    const before = this.statementOf(oldId);
    const after = this.planned.get(newId)?.statement;
    if (before === undefined || after === undefined) return false;
    if (nameKey(before) === nameKey(after)) return true;
    if (this.context.earlierDigests.get(oldId)?.has(textDigest(after))) return true;
    const [short, long] = matchKey(before).length <= matchKey(after).length ? [before, after] : [after, before];
    if (matchKey(short).trim().split(' ').length < MIN_WORDS_INSIDE) return false;
    return insideText(short, long) || (loose && wordsInside(short, long));
  }

  /** Язык называют так же: уровень у человека остаётся тем, что он подтвердил. */
  private sameLanguage(oldId: string, newId: string): boolean {
    const before = this.statementOf(oldId);
    const after = this.planned.get(newId)?.statement;
    if (before === undefined || after === undefined || !before.includes(' — ') || !after.includes(' — ')) return false;
    const name = (text: string) => matchKey(text.slice(0, text.indexOf(' — ')));
    return name(before).trim() !== '' && name(before) === name(after);
  }

  /** Совпадение по ключу: так запись сама переиспользует существующий факт. */
  private sameKey(oldId: string, newId: string): boolean {
    const before = this.statementOf(oldId);
    const after = this.planned.get(newId)?.statement;
    return before !== undefined && after !== undefined && nameKey(before) === nameKey(after);
  }

  private mergeBullets(oldBullets: readonly string[], newBullets: readonly string[]): string[] {
    const result = [...newBullets];
    for (const bullet of oldBullets.filter((id) => this.decided(id))) {
      const at = result.findIndex((id) => this.planned.has(id) && this.sameText(bullet, id));
      if (at >= 0) {
        const planned = result[at]!;
        if (!this.sameKey(bullet, planned)) {
          this.orphans.add(planned);
          result[at] = bullet;
        }
      } else if (this.context.keepAbsent) {
        result.push(bullet);
      }
    }
    return [...new Set(result)];
  }

  private placeHasDecision(place: ResumeExperienceInput): boolean {
    return this.decided(place.chronologyMemoryId) || place.bulletMemoryIds.some((id) => this.decided(id));
  }

  private samePlace(old: ResumeExperienceInput, fresh: ResumeExperienceInput): boolean {
    const employer =
      savedBackToFront(old, fresh) ||
      (!old.employer?.trim() && !fresh.employer?.trim() ? true : sameName(old.employer, fresh.employer));
    return (
      employer &&
      compatibleYears(yearOf(old.startDate), yearOf(fresh.startDate)) &&
      compatibleYears(yearOf(old.endDate), yearOf(fresh.endDate))
    );
  }

  private pinExperience(): readonly ResumeExperienceInput[] {
    const fresh = [...this.plan.draft.experience];
    const claimed = new Set<number>();
    const unmatched: ResumeExperienceInput[] = [];
    for (const old of this.previous.experience) {
      if (!this.placeHasDecision(old)) continue;
      const at = fresh.findIndex((place, index) => !claimed.has(index) && this.samePlace(old, place));
      if (at < 0) {
        if (this.context.keepAbsent && this.decided(old.chronologyMemoryId)) unmatched.push(this.onlyDecided(old));
        continue;
      }
      claimed.add(at);
      fresh[at] = this.mergePlace(old, fresh[at]!);
    }
    return [...fresh, ...unmatched];
  }

  private onlyDecided(place: ResumeExperienceInput): ResumeExperienceInput {
    const { descriptionMemoryId, ...rest } = place;
    return {
      ...rest,
      ...(this.decided(descriptionMemoryId) ? { descriptionMemoryId } : {}),
      bulletMemoryIds: place.bulletMemoryIds.filter((id) => this.decided(id)),
    };
  }

  private mergePlace(old: ResumeExperienceInput, fresh: ResumeExperienceInput): ResumeExperienceInput {
    const bullets = this.mergeBullets(old.bulletMemoryIds, fresh.bulletMemoryIds);
    const oldChronologyStays =
      this.decided(old.chronologyMemoryId) && !this.sameKey(old.chronologyMemoryId, fresh.chronologyMemoryId);
    if (!oldChronologyStays) {
      return { ...fresh, ...humanFields(old), ...humanFields(fresh), bulletMemoryIds: bullets };
    }
    this.orphans.add(fresh.chronologyMemoryId);
    if (fresh.descriptionMemoryId && !old.descriptionMemoryId) this.orphans.add(fresh.descriptionMemoryId);
    // B845: перевёрнутая пара это не правка человека, компания и должность берутся из нового чтения.
    const fixed = savedBackToFront(old, fresh) ? { employer: fresh.employer, title: fresh.title } : {};
    return { ...old, ...fixed, bulletMemoryIds: bullets };
  }

  private pinList<T extends EvidenceEntry>(
    fresh: readonly T[] | undefined,
    old: readonly T[] | undefined,
  ): readonly T[] | undefined {
    if (!old?.length) return fresh;
    const result = [...(fresh ?? [])];
    for (const entry of old) {
      const oldId = entry.evidenceMemoryId;
      if (!this.decided(oldId)) continue;
      const at = result.findIndex(
        (item) => item.evidenceMemoryId !== undefined && this.planned.has(item.evidenceMemoryId) &&
          (this.sameText(oldId, item.evidenceMemoryId, true) || this.sameLanguage(oldId, item.evidenceMemoryId)),
      );
      if (at >= 0) {
        const plannedId = result[at]!.evidenceMemoryId!;
        if (!this.sameKey(oldId, plannedId)) {
          this.orphans.add(plannedId);
          result[at] = entry;
        }
      } else if (this.context.keepAbsent) {
        result.push(entry);
      }
    }
    return fresh === undefined && result.length === 0 ? undefined : result;
  }
}

/** Только заданные списки: пустой ключ в черновик не попадает. */
function present(lists: Partial<Record<keyof ResumeDraft, unknown>>): Partial<ResumeDraft> {
  return Object.fromEntries(Object.entries(lists).filter(([, list]) => list !== undefined)) as Partial<ResumeDraft>;
}

function withoutIds(plan: ImportPlanPart, ids: ReadonlySet<string>): ImportPlanPart {
  const keepEntry = <T extends EvidenceEntry>(entry: T) =>
    entry.evidenceMemoryId === undefined || !ids.has(entry.evidenceMemoryId);
  const { draft } = plan;
  const filter = <T extends EvidenceEntry>(list: readonly T[] | undefined) => list?.filter(keepEntry);
  const aboutKept = draft.candidate.aboutMemoryId === undefined || !ids.has(draft.candidate.aboutMemoryId);
  return {
    entries: plan.entries.filter((entry) => !ids.has(entry.memoryId)),
    draft: {
      ...draft,
      candidate: aboutKept ? draft.candidate : omitAbout(draft.candidate),
      experience: draft.experience
        .filter((place) => !ids.has(place.chronologyMemoryId))
        .map((place) => ({
          ...place,
          bulletMemoryIds: place.bulletMemoryIds.filter((id) => !ids.has(id)),
          ...(place.descriptionMemoryId && ids.has(place.descriptionMemoryId) ? { descriptionMemoryId: undefined } : {}),
        })),
      education: filter(draft.education) ?? [],
      languages: filter(draft.languages) ?? [],
      ...present({
        skills: filter(draft.skills),
        courses: filter(draft.courses),
        tests: filter(draft.tests),
        recommendations: filter(draft.recommendations),
        certifications: filter(draft.certifications),
        projects: filter(draft.projects),
        achievements: filter(draft.achievements),
      }),
    },
  };
}

function omitAbout(candidate: ResumeDraft['candidate']): ResumeDraft['candidate'] {
  const { about: _about, aboutMemoryId: _id, aboutOrigin: _origin, ...rest } = candidate;
  return rest;
}
