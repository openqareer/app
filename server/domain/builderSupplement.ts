import type { ProfileItem } from './candidateProfileEdits';
import { insertedByDate, itemFactIds, SECTION_LIMITS } from './keepCandidateEdits';
import type { ImportPlanPart, KnownFact, PlannedEntry } from './resumeDecidedFacts';
import { textDigest } from './resumeDecidedFacts';
import { MAX_BULLETS_PER_PLACE, type ResumeDraft, type ResumeExperienceInput } from './resumeDraft';
import { matchKey, yearOf } from './resumeGroundingText';
import { placePeriodStatement } from './resumeImport';

/**
 * B958: профиль главный, резюме из конструктора — выборка из него. Сохранение добавляет новое и
 * обновляет совпавшее, из профиля ничего не уходит. Id в конструкторе нет: записи узнаются по содержанию.
 */
export interface BuilderSupplementContext {
  readonly previous: ResumeDraft;
  readonly facts: ReadonlyMap<string, KnownFact>;
  /** Отпечатки прежних текстов исправленных фактов. */
  readonly earlierDigests: ReadonlyMap<string, ReadonlySet<string>>;
}

const BUILDER_SECTIONS = ['experience', 'education', 'languages', 'skills'] as const;
type Section = (typeof BUILDER_SECTIONS)[number];
type Rule = (fresh: ProfileItem, old: ProfileItem) => boolean;

/** Чья это компания: с новым названием прежние ответы о ней и логотип уже не про неё. */
const EMPLOYER_FIELDS = ['employerRealName', 'employerNameMemoryId', 'employerMaskKept', 'employerLogoMediaId', 'employerGroupKey'];
const MAX_ABOUT = 10_000;
const MAX_LINKS = 20;

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
/** «C++» и «C#» — разные названия, хотя слова в них одни. */
const keyOf = (value: string) => `${matchKey(value).trim()}|${(value.match(/[+#]/gu) ?? []).join('')}`;
const same = (left: unknown, right: unknown) =>
  matchKey(text(left)).trim() !== '' && keyOf(text(left)) === keyOf(text(right));

const LEGAL_FORM = /(?<![\p{L}\p{N}])(?:ооо|оао|зао|пао|ао|ип|inc|llc|ltd|gmbh|corp|plc)(?![\p{L}\p{N}])/giu;
/** Название целиком: «Газпром» и «Газпром нефть» — разные компании, «ООО Газпром» и «Газпром» — одна. */
const sameCompany: Rule = (a, b) =>
  same(text(a.employer).replace(LEGAL_FORM, ' '), text(b.employer).replace(LEGAL_FORM, ' ')) || same(a.employer, b.employer);
const sameRole: Rule = (a, b) => same(a.title, b.title);
const isYear = (value: string) => /^\d{4}$/u.test(value);

/** Год без месяца и дата того же года — одно и то же начало. */
function sameDate(left: unknown, right: unknown): boolean {
  const [a, b] = [text(left), text(right)];
  if (!a || !b) return false;
  return a === b || ((isYear(a) || isYear(b)) && yearOf(a) === yearOf(b));
}
const sameStart: Rule = (a, b) => sameDate(a.startDate, b.startDate);

const monthsOf = (value: unknown, ending: string) => (isYear(text(value)) ? `${text(value)}-${ending}` : text(value));
/** Периоды пересекаются или неизвестны; второй заход в ту же компанию — отдельная запись. */
const isSamePeriod: Rule = (a, b) => {
  if (!text(a.startDate) || !text(b.startDate)) return true;
  const endOf = (item: ProfileItem) => monthsOf(item.endDate, '12') || (item.current ? '9999' : monthsOf(item.startDate, '12'));
  return monthsOf(a.startDate, '01') <= endOf(b) && monthsOf(b.startDate, '01') <= endOf(a);
};
const all = (...rules: readonly Rule[]): Rule => (a, b) => rules.every((rule) => rule(a, b));

/** От точного совпадения к неполному: переименованы компания, должность или поправлено начало. */
const RULES: Readonly<Record<Section, readonly Rule[]>> = {
  experience: [
    all(sameCompany, sameRole, sameStart),
    all(sameCompany, sameStart),
    all(sameCompany, sameRole, isSamePeriod),
    all(sameRole, sameStart),
  ],
  education: [
    (a, b) => same(a.institution, b.institution) && same(a.qualification, b.qualification),
    (a, b) => same(a.institution, b.institution) && (!text(a.qualification) || !text(b.qualification)),
  ],
  languages: [(a, b) => same(a.name, b.name)],
  skills: [(a, b) => same(a.name, b.name)],
};

const listOf = (draft: ResumeDraft, section: Section) =>
  (draft[section] ?? []) as unknown as readonly ProfileItem[];

/** Пара засчитывается, только если она единственная; точных двойников профиля третьим не дополняем. */
function pairsOf(section: Section, fresh: readonly ProfileItem[], previous: readonly ProfileItem[]) {
  const pairs = new Map<string, ProfileItem>();
  RULES[section].forEach((rule, tier) => {
    const taken = new Set([...pairs.values()].map((old) => old.id));
    const open = fresh.filter((item) => !pairs.has(item.id));
    const free = previous.filter((old) => !taken.has(old.id));
    for (const item of open) {
      const olds = free.filter((old) => rule(item, old));
      const rivals = open.filter((other) => olds.some((old) => rule(other, old)));
      const isSure = tier === 0 ? olds.length > 0 : olds.length === 1 && rivals.length === 1;
      const old = olds.find(({ id }) => ![...pairs.values()].some((used) => used.id === id));
      if (isSure && old) pairs.set(item.id, old);
    }
  });
  return pairs;
}

/** Заполненное в конструкторе; год без месяца точную дату того же года не меняет. */
function filledFields(section: Section, fresh: ProfileItem, old: ProfileItem): Partial<ProfileItem> {
  const names: Readonly<Record<Section, readonly string[]>> = {
    experience: ['title', 'employer', 'location', 'startDate'],
    education: ['institution', 'qualification', 'endDate'],
    languages: ['cefr', 'sourceLabel'],
    skills: [],
  };
  const isNews = (key: string) => {
    if (!text(fresh[key]) || text(fresh[key]) === text(old[key])) return false;
    return !(key.endsWith('Date') && isYear(text(fresh[key])) && sameDate(fresh[key], old[key]));
  };
  const fields = Object.fromEntries(names[section].filter(isNews).map((key) => [key, fresh[key]]));
  // Уровень один: новый код или слова источника заменяют прежний целиком.
  if (section === 'languages' && Object.keys(fields).length > 0) return { cefr: fresh.cefr, sourceLabel: fresh.sourceLabel };
  if (section !== 'experience') return fields;
  if (fresh.current && !old.current) return { ...fields, current: true, endDate: undefined };
  if (!text(fresh.endDate) || (!old.current && sameDate(fresh.endDate, old.endDate) && isYear(text(fresh.endDate)))) return fields;
  return old.current || fresh.endDate !== old.endDate ? { ...fields, current: false, endDate: fresh.endDate } : fields;
}

const withoutKeys = (item: ProfileItem, keys: readonly string[]): ProfileItem =>
  Object.fromEntries(Object.entries(item).filter(([key]) => !keys.includes(key))) as ProfileItem;

class Supplement {
  private readonly entries: Map<string, PlannedEntry>;

  constructor(
    private readonly plan: ImportPlanPart,
    private readonly context: BuilderSupplementContext,
  ) {
    this.entries = new Map(plan.entries.map((entry) => [entry.memoryId, entry]));
  }

  run(): ImportPlanPart {
    const { previous } = this.context;
    const lists = Object.fromEntries(BUILDER_SECTIONS.map((section) => [section, this.section(section)]));
    const targetRole = this.plan.draft.targetRole ?? previous.targetRole;
    const draft = {
      ...previous,
      ...(targetRole ? { targetRole } : {}),
      candidate: this.candidate(),
      ...lists,
    } as unknown as ResumeDraft;
    return { entries: [...this.entries.values()], draft };
  }

  private section(section: Section): readonly ProfileItem[] {
    const previous = listOf(this.context.previous, section);
    const fresh = listOf(this.plan.draft, section);
    const pairs = pairsOf(section, fresh, previous);
    const freshOf = new Map([...pairs].map(([id, old]) => [old.id, fresh.find((item) => item.id === id)!]));
    const updated = previous.map((old) => {
      const item = freshOf.get(old.id);
      return item ? this.updated(section, item, old) : old;
    });
    const unknown = fresh.filter((item) => !pairs.has(item.id));
    const room = Math.max(0, SECTION_LIMITS[section]! - previous.length);
    unknown.slice(room).forEach((item) => this.drop(itemFactIds(item)));
    return unknown
      .slice(0, room)
      .reduce<readonly ProfileItem[]>(
        (list, item) => (section === 'experience' ? insertedByDate(list, item) : [...list, item]),
        updated,
      );
  }

  private updated(section: Section, fresh: ProfileItem, old: ProfileItem): ProfileItem {
    const fields = filledFields(section, fresh, old);
    const factKey = section === 'experience' ? 'chronologyMemoryId' : 'evidenceMemoryId';
    const factId = fresh[factKey] as string;
    const isChanged = Object.keys(fields).length > 0;
    const isRenamed = 'employer' in fields && !sameCompany(fresh, old);
    const kept = isRenamed ? withoutKeys(old, EMPLOYER_FIELDS) : old;
    const merged: ProfileItem = isChanged ? { ...kept, ...fields, id: old.id, [factKey]: factId } : old;
    if (isChanged) this.retell(section, factId, merged);
    else this.drop([factId]);
    return section === 'experience' ? { ...merged, bulletMemoryIds: this.lines(fresh, old) } : merged;
  }

  /** Новый факт говорит то, что теперь стоит в профиле, вместе с тем, чего в конструкторе не было. */
  private retell(section: Section, factId: string, item: ProfileItem): void {
    const entry = this.entries.get(factId);
    if (!entry) return;
    const said =
      section === 'experience'
        ? placePeriodStatement(item as unknown as ResumeExperienceInput, entry.statement)
        : section === 'education'
          ? [item.institution, item.qualification, item.endDate].map(text).filter(Boolean).join(', ')
          : entry.statement;
    this.entries.set(factId, { ...entry, statement: said });
  }

  /** Пункты профиля остаются все, из конструктора добавляются только новые. */
  private lines(fresh: ProfileItem, old: ProfileItem): readonly string[] {
    const own = (old.bulletMemoryIds ?? []) as readonly string[];
    const known = [...own, ...(old.descriptionMemoryId ? [old.descriptionMemoryId as string] : [])];
    const added = ((fresh.bulletMemoryIds ?? []) as readonly string[]).filter((id) => {
      const said = this.entries.get(id)?.statement;
      return said !== undefined && !known.some((oldId) => this.says(oldId, said));
    });
    const taken = added.slice(0, Math.max(0, MAX_BULLETS_PER_PLACE - own.length));
    this.drop(((fresh.bulletMemoryIds ?? []) as readonly string[]).filter((id) => !taken.includes(id)));
    return [...own, ...taken];
  }

  private says(oldId: string, statement: string): boolean {
    if (this.context.earlierDigests.get(oldId)?.has(textDigest(statement))) return true;
    return same(this.context.facts.get(oldId)?.statement, statement);
  }

  private candidate(): ResumeDraft['candidate'] {
    const own = this.context.previous.candidate;
    const typed = this.plan.draft.candidate;
    // Город с известным источником импорт без источника не меняет (B641), и факта о другом городе нет.
    const isCityHeld = Boolean(own.locationOrigin && text(own.contact?.location));
    if (isCityHeld) this.drop(this.plan.entries.map(({ memoryId }) => memoryId).filter((id) => id.endsWith('-location')));
    const contact = Object.entries(typed.contact ?? {}).filter(
      ([key, value]) => key !== 'links' && text(value) && !(isCityHeld && key === 'location'),
    );
    const links = [...(own.contact?.links ?? [])];
    const added = (typed.contact?.links ?? []).filter((link) => !links.includes(link));
    return {
      ...own,
      ...(text(typed.fullName) ? { fullName: typed.fullName } : {}),
      ...(text(typed.headline) ? { headline: typed.headline } : {}),
      contact: { ...own.contact, ...Object.fromEntries(contact), links: [...links, ...added].slice(0, Math.max(links.length, MAX_LINKS)) },
      ...this.about(),
    };
  }

  /** «Ключевые результаты» и прочие разделы файла дописываются к «О себе», сам текст остаётся. */
  private about(): Partial<ResumeDraft['candidate']> {
    const own = this.context.previous.candidate;
    const { about: typed, aboutMemoryId } = this.plan.draft.candidate;
    if (!text(own.about)) return typed ? { about: typed, aboutMemoryId } : {};
    const known = new Set(text(own.about).split('\n').map(matchKey));
    const added = text(typed)
      .split('\n\n')
      .map((block) => block.split('\n').filter((row) => !known.has(matchKey(row))).join('\n').trim())
      .filter(Boolean);
    const about = [text(own.about), ...added].join('\n\n');
    if (added.length === 0 || about.length > MAX_ABOUT) {
      this.drop(aboutMemoryId ? [aboutMemoryId] : []);
      return {};
    }
    const entry = aboutMemoryId ? this.entries.get(aboutMemoryId) : undefined;
    if (entry) this.entries.set(entry.memoryId, { ...entry, statement: about.replace(/\s+/gu, ' ').slice(0, 1_000) });
    return { about, ...(entry ? { aboutMemoryId: entry.memoryId } : {}) };
  }

  private drop(ids: readonly string[]): void {
    ids.forEach((id) => this.entries.delete(id));
  }
}

export function supplementFromBuilder(plan: ImportPlanPart, context: BuilderSupplementContext): ImportPlanPart {
  return new Supplement(plan, context).run();
}
