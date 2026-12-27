import type { CandidateEdits, ItemEdits, ProfileItem } from './candidateProfileEdits';
import { lineIds, sameItem } from './candidateProfileEdits';
import { isInternalField, LIST_SECTIONS } from './profileChangeDiff';
import type { ImportPlanPart, PlannedEntry, KnownFact } from './resumeDecidedFacts';
import { textDigest } from './resumeDecidedFacts';
import { MAX_BULLETS_PER_PLACE, type ResumeDraft, type ResumeExperienceInput } from './resumeDraft';
import { matchKey } from './resumeGroundingText';
import { isImportedMemoryId, placePeriodStatement } from './resumeImport';
import { placeAnswers } from './resumeReimportMerge';
import { clearedContacts } from './contactClearing';
import { formatFields, heldFields, renamedPairs, supplemented } from './profileLeads';
import {
  isRemovedPlain,
  PLAIN_SECTIONS,
  plainJournalSection,
  plainRecords,
  samePlain,
  wasPlain,
  type PlainRecord,
  type PlainSection,
} from './plainRecords';
import { recordId } from './standingRecords';

/**
 * B949: последняя правка кандидата важнее любого импорта. Поля, которые он поставил, остаются,
 * убранное не возвращается; нетронутое и новое берётся из источника.
 */
export interface CandidateEditContext {
  readonly previous: ResumeDraft;
  readonly edits: CandidateEdits;
  /** Живые факты профиля. */
  readonly facts: ReadonlyMap<string, Omit<KnownFact, 'domain'>>;
  /** Площадка, с которой пришло обновление. */
  readonly platform: string | undefined;
  /** Тексты фактов вместе со снятыми: по ним узнаётся убранная строка. */
  readonly statements: ReadonlyMap<string, string>;
  /** Отпечатки прежних текстов исправленных фактов. */
  readonly earlierDigests: ReadonlyMap<string, ReadonlySet<string>>;
  /** Факты, которые снял сам кандидат: их записи профиль не держит. */
  readonly deletedFactIds: ReadonlySet<string>;
  /**
   * Обновление с площадки (B951): профиль главный. Она дополняет пустое и добавляет новое,
   * заполненное не меняет, записей не убирает. Файл и замена источника держат только правки
   * кандидата и вписанные им записи (B811).
   */
  readonly profileLeads: boolean;
}

const PLACE_RECORD_FIELDS = ['title', 'employer', 'startDate', 'endDate', 'current'] as const;
const PERIOD_END_FIELDS = ['endDate', 'current'];
const PLACE_LINE = /-(?:resp|ach)-\d+-\d+$/u;
/** Пределы разделов в схеме профиля. */
const PLAIN_SECTION_LIMIT = 50;
export const SECTION_LIMITS: Readonly<Record<string, number>> = {
  experience: 50,
  education: 30,
  languages: 30,
  skills: 100,
  projects: 50,
  certifications: 50,
  courses: 50,
  achievements: 100,
};

type Section = (typeof LIST_SECTIONS)[number];

const listOf = (draft: ResumeDraft, section: Section) =>
  (draft[section] ?? []) as unknown as readonly ProfileItem[];

export function itemFactIds(item: ProfileItem): string[] {
  const records = [item.chronologyMemoryId, item.evidenceMemoryId] as (string | undefined)[];
  return [...records.filter((id) => id !== undefined), ...lineIds(item)];
}

export function keepCandidateEdits(plan: ImportPlanPart, context: CandidateEditContext): ImportPlanPart {
  return new EditKeeper(plan, context).run();
}

class EditKeeper {
  private readonly entries: Map<string, PlannedEntry>;

  constructor(
    private readonly plan: ImportPlanPart,
    private readonly context: CandidateEditContext,
  ) {
    this.entries = new Map(plan.entries.map((entry) => [entry.memoryId, entry]));
  }

  run(): ImportPlanPart {
    const { draft } = this.plan;
    const lists = LIST_SECTIONS.flatMap((section) => {
      const merged = this.mergeSection(section);
      return draft[section] === undefined && merged.length === 0 ? [] : [[section, merged] as const];
    });
    const kept = {
      ...draft,
      candidate: this.mergeTexts(draft.candidate),
      ...Object.fromEntries([...lists, ...this.plainSections()]),
    } as ResumeDraft;
    return { entries: this.linkedEntries(kept), draft: kept };
  }

  /** Строка площадки, которую не взяло ни одно место, фактом памяти не становится. */
  private linkedEntries(draft: ResumeDraft): PlannedEntry[] {
    const entries = [...this.entries.values()];
    if (!this.context.profileLeads) return entries;
    const lines = new Set(listOf(draft, 'experience').flatMap(lineIds));
    return entries.filter(({ memoryId }) => !PLACE_LINE.test(memoryId) || lines.has(memoryId));
  }

  private mergeTexts(fresh: ResumeDraft['candidate']): ResumeDraft['candidate'] {
    const { edits, profileLeads, deletedFactIds } = this.context;
    const own = this.context.previous.candidate;
    const holdsHeadline = edits.texts.has('headline') || (profileLeads && Boolean(own.headline?.trim()));
    const aboutStands = Boolean(own.about?.trim()) && !deletedFactIds.has(own.aboutMemoryId ?? '');
    const withHeadline = holdsHeadline ? { ...fresh, headline: own.headline } : fresh;
    if (holdsHeadline) this.dropSourceText('-headline', own.headline);
    const location = own.contact?.location;
    if (profileLeads && (location || clearedContacts(this.context.previous, edits.texts).has('location'))) {
      this.dropSourceText('-location', location);
    }
    if (!edits.texts.has('about') && !(profileLeads && aboutStands)) return withHeadline;
    this.dropSourceText('-about', own.about);
    const { about: _about, aboutMemoryId: _id, aboutOrigin: _origin, ...rest } = withHeadline;
    return {
      ...rest,
      ...(own.about ? { about: own.about } : {}),
      ...(own.aboutMemoryId ? { aboutMemoryId: own.aboutMemoryId } : {}),
      ...(own.aboutOrigin ? { aboutOrigin: own.aboutOrigin } : {}),
    };
  }

  private plainSections(): [string, unknown][] {
    return PLAIN_SECTIONS.flatMap((section): [string, unknown][] => {
      const previous = plainRecords(this.context.previous, section);
      const source = plainRecords(this.plan.draft, section);
      const pairs = this.pairPlain(section, source, previous);
      const fresh = source.filter((item) => pairs.has(item) || !this.wasPlainRemoved(section, item));
      source
        .filter((item) => !fresh.includes(item))
        .forEach((item) => itemFactIds(item).forEach((id) => this.entries.delete(id)));
      const present = new Set(pairs.values());
      const absent = previous.filter((item) => !present.has(item) && this.keepsAbsentPlain(section, item));
      const taken = fresh.slice(0, Math.max(0, PLAIN_SECTION_LIMIT - absent.length));
      if (!this.context.profileLeads || previous.length === 0) {
        return absent.length > 0 || fresh.length < source.length ? [[section, [...taken, ...absent]]] : [];
      }
      const added = taken.map((item) => {
        const old = pairs.get(item);
        if (!old) return item;
        const own = this.plainEdits(section).get(old.id)?.fields ?? new Set<string>();
        return withFields(supplemented(item, old), old, ownFields(own, old));
      });
      return [[section, [...added, ...absent]]];
    });
  }

  /** Файл без записи уводит её, если кандидат не вписал её сам; площадка только дополняет. */
  private keepsAbsentPlain(section: PlainSection, item: PlainRecord): boolean {
    if (this.plainEdits(section).get(item.id)?.createdByCandidate) return true;
    return this.context.profileLeads && !this.context.deletedFactIds.has(item.evidenceMemoryId ?? '');
  }

  private plainEdits(section: PlainSection): ReadonlyMap<string, ItemEdits> {
    return this.context.edits.items.get(plainJournalSection(section)) ?? new Map();
  }

  /** Запись источника → запись профиля: по нынешнему виду, затем по прежним редакциям. */
  private pairPlain(
    section: PlainSection,
    fresh: readonly PlainRecord[],
    previous: readonly PlainRecord[],
  ): ReadonlyMap<PlainRecord, PlainRecord> {
    const edits = this.plainEdits(section);
    const pairs = new Map<PlainRecord, PlainRecord>();
    const taken = new Set<PlainRecord>();
    const rules: readonly ((item: PlainRecord, old: PlainRecord) => boolean)[] = [
      samePlain,
      (item, old) => (edits.get(old.id)?.versions ?? []).some((version) => wasPlain(item, version)),
    ];
    for (const matches of rules) {
      for (const item of fresh) {
        if (pairs.has(item)) continue;
        const old = previous.find((candidate) => !taken.has(candidate) && matches(item, candidate));
        if (!old) continue;
        pairs.set(item, old);
        taken.add(old);
      }
    }
    return pairs;
  }

  private wasPlainRemoved(section: PlainSection, item: PlainRecord): boolean {
    return [...this.plainEdits(section).values()].some(
      (edits) => edits.removedByCandidate && edits.versions.some((version) => isRemovedPlain(item, version)),
    );
  }

  /** Текст источника, вместо которого стоит свой, фактом профиля не становится. */
  private dropSourceText(suffix: string, own: string | undefined): void {
    for (const entry of this.plan.entries) {
      if (entry.memoryId.endsWith(suffix) && matchKey(entry.statement) !== matchKey(own ?? '')) {
        this.entries.delete(entry.memoryId);
      }
    }
  }

  private editsOf(section: Section, id: string): ItemEdits | undefined {
    return this.context.edits.items.get(section)?.get(id);
  }

  private mergeSection(section: Section): readonly ProfileItem[] {
    const fresh = listOf(this.plan.draft, section);
    const previous = listOf(this.context.previous, section);
    const pairs = this.pairUp(section, fresh, previous);
    const present = new Set([...pairs.values()].map((item) => item.id));
    const absent = previous.filter((item) => !present.has(item.id) && this.keepsAbsent(section, item));
    // Запись без факта источника план переносит из профиля сам: в источнике она может стоять под прежним названием.
    const carried = fresh.filter((item) => pairs.has(item.id) && recordId(pairs.get(item.id)!) === recordId(item));
    let room = SECTION_LIMITS[section]! - pairs.size - absent.length;
    const merged = fresh.flatMap((item) => {
      const old = pairs.get(item.id);
      if (old) return [this.mergeItem(section, item, old, this.context.profileLeads)];
      if (!this.wasRemoved(section, item) && !this.isEarlierName(section, item, carried) && room > 0) {
        room -= 1;
        const lost = this.lostToImport(section, item);
        return [lost ? this.mergeItem(section, item, lost, false) : item];
      }
      itemFactIds(item).forEach((id) => this.entries.delete(id));
      return [];
    });
    return absent.reduce<readonly ProfileItem[]>(
      (list, item) => (section === 'experience' ? insertedByDate(list, item) : [...list, item]),
      merged,
    );
  }

  /** Запись источника → запись профиля: по id, по нынешнему виду, затем по прежним редакциям. */
  private pairUp(
    section: Section,
    fresh: readonly ProfileItem[],
    previous: readonly ProfileItem[],
  ): ReadonlyMap<string, ProfileItem> {
    const pairs = new Map<string, ProfileItem>();
    const taken = new Set<string>();
    const rules: readonly ((item: ProfileItem, old: ProfileItem) => boolean)[] = [
      (item, old) => item.id === old.id,
      (item, old) => sameItem(section, item, old),
      (item, old) =>
        (this.editsOf(section, old.id)?.versions ?? []).some((version) => sameItem(section, item, version)),
    ];
    for (const matches of rules) {
      for (const item of fresh) {
        if (pairs.has(item.id)) continue;
        const old = previous.find((candidate) => !taken.has(candidate.id) && matches(item, candidate));
        if (!old) continue;
        pairs.set(item.id, old);
        taken.add(old.id);
      }
    }
    if (!this.context.profileLeads) return pairs;
    const gone = previous.filter(
      (old) =>
        !taken.has(old.id) &&
        this.keepsAbsent(section, old) &&
        this.context.facts.get(recordId(old) ?? '')?.platform === this.context.platform &&
        !this.editsOf(section, old.id)?.createdByCandidate,
    );
    const unknown = fresh.filter((item) => !pairs.has(item.id));
    return new Map([...pairs, ...renamedPairs(section, unknown, gone).map(([item, old]) => [item.id, old] as const)]);
  }

  private wasRemoved(section: Section, item: ProfileItem): boolean {
    return [...(this.context.edits.items.get(section)?.values() ?? [])].some(
      (edits) =>
        edits.removedByCandidate && edits.versions.some((version) => sameItem(section, item, version)),
    );
  }

  private isEarlierName(section: Section, item: ProfileItem, carried: readonly ProfileItem[]): boolean {
    return carried.some(({ id }) =>
      (this.editsOf(section, id)?.versions ?? []).some((version) => sameItem(section, item, version)),
    );
  }

  /** Прежний вид записи, которую увёл новый файл: её правки держатся и после возвращения. */
  private lostToImport(section: Section, item: ProfileItem): ProfileItem | undefined {
    return [...(this.context.edits.items.get(section)?.values() ?? [])]
      .filter((edits) => edits.lostToImport)
      .find((edits) => edits.versions.some((version) => sameItem(section, item, version)))
      ?.versions.at(-1);
  }

  /** Записи в источнике нет. Место не уходит вместе с одной записью о должности. */
  private keepsAbsent(section: Section, item: ProfileItem): boolean {
    if (this.editsOf(section, item.id)?.createdByCandidate) return true;
    if (!this.context.profileLeads) return false;
    return section === 'experience' || !this.context.deletedFactIds.has(recordId(item) ?? '');
  }

  private corrected(id: unknown): boolean {
    return this.context.facts.get(id as string)?.status === 'corrected';
  }

  /** `holdsFilled` — запись стоит в профиле, и обновление с площадки заполненного в ней не меняет. */
  private mergeItem(section: Section, fresh: ProfileItem, old: ProfileItem, holdsFilled: boolean): ProfileItem {
    const edits = this.editsOf(section, old.id);
    const factId = recordId(old);
    const touched = Boolean(edits && (edits.fields.size || edits.addedLines.size || edits.removedLines.size));
    const described = section === 'experience' && this.isDescribed(old);
    if (!holdsFilled && !described && !touched && ![factId, ...lineIds(old)].some((id) => this.corrected(id))) return fresh;
    const edited = ownFields(edits?.fields ?? new Set(), old);
    const own = holdsFilled ? [...edited, ...heldFields(section, fresh, old)] : edited;
    if (section === 'experience') return this.mergePlace(fresh, old, own, edits);
    const merged = withFields({ ...fresh, id: old.id }, old, own);
    if (own.length === 0 && !this.corrected(factId)) return merged;
    if (!this.context.facts.has(factId as string)) {
      this.retell(fresh, merged, own);
      return merged;
    }
    // Площадка только дополнила запись: её факт и говорит это полнее.
    if (holdsFilled && !this.corrected(factId) && own.every((field) => !changed(fresh[field], old[field]))) {
      return merged;
    }
    this.reuse(fresh.evidenceMemoryId as string, factId as string);
    return { ...merged, evidenceMemoryId: factId };
  }

  /** Прежнего факта у записи нет: новый говорит то, что стоит в профиле, а не на площадке. */
  private retell(fresh: ProfileItem, merged: ProfileItem, own: readonly string[]): void {
    const entry = this.entries.get(fresh.evidenceMemoryId as string);
    if (!entry) return;
    const statement = own.reduce((text, field) => {
      const [theirs, ours] = [fresh[field], merged[field]];
      return typeof theirs === 'string' && theirs && typeof ours === 'string' ? text.replace(theirs, () => ours) : text;
    }, entry.statement);
    this.entries.set(entry.memoryId, { ...entry, statement });
  }

  private mergePlace(
    fresh: ProfileItem,
    old: ProfileItem,
    own: readonly string[],
    edits: ItemEdits | undefined,
  ): ProfileItem {
    const answers = placeAnswers(old as unknown as ResumeExperienceInput);
    const kept = this.isDescribed(old) ? [...own, ...formatFields(fresh)] : own;
    const merged = withFields({ ...fresh, ...answers, id: old.id }, old, kept);
    const chronologyMemoryId = this.placeRecord(merged, old, own);
    return { ...merged, chronologyMemoryId, ...this.mergeLines(fresh, old, edits) } as ProfileItem;
  }

  /** Запись «Должность — Компания (период)» говорит то же, что поля места. */
  private placeRecord(merged: ProfileItem, old: ProfileItem, own: readonly string[]): string {
    const freshId = merged.chronologyMemoryId as string;
    const oldId = old.chronologyMemoryId as string;
    const edited = PLACE_RECORD_FIELDS.some((field) => own.includes(field)) || this.corrected(oldId);
    if (freshId === oldId || !edited) return freshId;
    const same = PLACE_RECORD_FIELDS.every((field) => (merged[field] || undefined) === (old[field] || undefined));
    if (same && this.context.facts.has(oldId)) {
      this.reuse(freshId, oldId);
      return oldId;
    }
    const entry = this.entries.get(freshId);
    if (entry) {
      const statement = placePeriodStatement(merged as unknown as ResumeExperienceInput, entry.statement);
      this.entries.set(freshId, { ...entry, statement });
    }
    return freshId;
  }

  private statementOf(id: string): string {
    return this.entries.get(id)?.statement ?? this.context.statements.get(id) ?? '';
  }

  /** Строка источника — это строка профиля, как есть или до исправления кандидатом. */
  private sameLine(freshId: string, oldId: string): boolean {
    if (freshId === oldId) return true;
    const statement = this.statementOf(freshId);
    return (
      sameWords(statement, this.statementOf(oldId)) ||
      Boolean(this.context.earlierDigests.get(oldId)?.has(textDigest(statement)))
    );
  }

  /** Место, у которого в профиле уже есть описание: строки и формат источника в него не идут. */
  private isDescribed(old: ProfileItem): boolean {
    return this.context.profileLeads && lineIds(old).some((id) => this.context.facts.has(id));
  }

  private isOwnLine(id: string, edits: ItemEdits | undefined): boolean {
    // Факт, которого в памяти уже нет, строкой места не станет.
    if (!this.context.facts.has(id)) return false;
    return !isImportedMemoryId(id) || this.corrected(id) || Boolean(edits?.addedLines.has(id));
  }

  /** Площадка говорит то же, что факт профиля: он остаётся под своим id и получает её отметку. */
  private reuse(freshId: string, oldId: string): void {
    if (freshId === oldId) return;
    const entry = this.entries.get(freshId);
    this.entries.delete(freshId);
    const live = this.context.facts.get(oldId);
    if (entry && live && sameWords(entry.statement, live.statement)) {
      this.entries.set(oldId, { ...entry, memoryId: oldId });
    }
  }

  private mergeLines(
    fresh: ProfileItem,
    old: ProfileItem,
    edits: ItemEdits | undefined,
  ): Partial<Record<'bulletMemoryIds' | 'descriptionMemoryId', unknown>> {
    if (this.isDescribed(old)) return this.profileLines(fresh, old);
    const rest = [...(fresh.bulletMemoryIds as readonly string[])];
    const kept = (old.bulletMemoryIds as readonly string[]).filter((oldId) => {
      const at = rest.findIndex((freshId) => this.sameLine(freshId, oldId));
      if (at < 0) return this.isOwnLine(oldId, edits);
      if (!this.context.facts.has(oldId)) return false;
      this.reuse(rest[at]!, oldId);
      rest.splice(at, 1);
      return true;
    });
    const gone = [...(edits?.removedLines ?? [])];
    const added = rest.filter((freshId) => {
      const removed = gone.find((oldId) => this.sameLine(freshId, oldId));
      if (removed) this.reuse(freshId, removed);
      return !removed;
    });
    const description = old.descriptionMemoryId as string | undefined;
    const ownDescription = description !== undefined && this.isOwnLine(description, edits);
    return {
      bulletMemoryIds: [...kept, ...added].slice(0, MAX_BULLETS_PER_PLACE),
      ...(ownDescription ? { descriptionMemoryId: description } : {}),
    };
  }

  /** Описание места — только из профиля; строки источника не становятся и фактами. */
  private profileLines(
    fresh: ProfileItem,
    old: ProfileItem,
  ): Partial<Record<'bulletMemoryIds' | 'descriptionMemoryId', unknown>> {
    const own = lineIds(old).filter((id) => this.context.facts.has(id));
    for (const freshId of lineIds(fresh)) {
      const same = own.find((oldId) => this.sameLine(freshId, oldId));
      if (same) this.reuse(freshId, same);
      else this.entries.delete(freshId);
    }
    const description = own.find((id) => id === old.descriptionMemoryId);
    return {
      bulletMemoryIds: (old.bulletMemoryIds as readonly string[]).filter((id) => own.includes(id)),
      descriptionMemoryId: description,
    };
  }
}

const changed = (left: unknown, right: unknown) => JSON.stringify(left) !== JSON.stringify(right);

const sameWords = (left: string, right: string) =>
  matchKey(left).trim() !== '' && matchKey(left) === matchKey(right);

/** Поля, которые держит кандидат; конец периода и «по настоящее время» — одно решение. */
function ownFields(fields: ReadonlySet<string>, old: ProfileItem): readonly string[] {
  const own = [...fields].filter((field) => !isInternalField(field));
  if (!('current' in old) && !('endDate' in old)) return own;
  return own.some((field) => PERIOD_END_FIELDS.includes(field)) ? [...own, ...PERIOD_END_FIELDS] : own;
}

function withFields(item: ProfileItem, old: ProfileItem, fields: readonly string[]): ProfileItem {
  const source = Object.entries(item).filter(([key]) => !fields.includes(key));
  const own = Object.entries(old).filter(([key]) => fields.includes(key));
  return Object.fromEntries([...source, ...own]) as ProfileItem;
}

/** Место встаёт перед первым, которое началось раньше него. */
export function insertedByDate(list: readonly ProfileItem[], item: ProfileItem): readonly ProfileItem[] {
  const start = item.startDate as string | undefined;
  const at = start
    ? list.findIndex((other) => typeof other.startDate === 'string' && other.startDate < start)
    : -1;
  return at < 0 ? [...list, item] : [...list.slice(0, at), item, ...list.slice(at)];
}
