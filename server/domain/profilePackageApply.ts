import {
  PROFILE_ABOUT_MAX,
  type ProfilePackageDecision,
  type ProfilePackageWrittenLine,
} from '../../shared/profilePackage';
import type { PackageContent, PackageLine } from './profilePackage';
import { saysTheSame } from './textStems';
import {
  MAX_BULLETS_PER_PLACE,
  type ResumeCandidateInput,
  type ResumeDraft,
  type ResumeExperienceInput,
  type ResumeProjectInput,
} from './resumeDraft';
import { diffProfileDrafts, type ProfileValueChange } from './profileChangeDiff';
import { experienceStatement } from './resumeExperienceEvidence';

/** Внесение пакета в черновик профиля и его отмена: чистые функции, запись делает хранилище. */
export interface PackageMemory {
  readonly id: string;
  readonly statement: string;
  readonly kind: 'fact' | 'preference';
  readonly domain: 'responsibility' | 'preference' | 'constraint';
  readonly sourceFactIds: readonly string[];
}

export interface AppliedPackage {
  readonly draft: ResumeDraft;
  readonly memories: readonly PackageMemory[];
  /** Записи беседы, которые пакет заменил или отбросил. */
  readonly supersededFactIds: readonly string[];
  /** Из них — строки мест, которые пакет заменил: они уходят, откуда бы ни пришли. */
  readonly replacedFactIds: readonly string[];
  /** Внесённые строки: их показывает «История». */
  readonly written: readonly ProfilePackageWrittenLine[];
}

/** Правка текста не годится: пустая строка или команда без числа. */
export class InvalidPackageEditError extends Error {}

const MAX_SKILLS = 100;
const MAX_PLACE_TOOLS = 50;
const MAX_PLACES = 50;
const MAX_PROJECTS = 50;
const LABEL_MAX = 300;

const nameKey = (name: string): string =>
  name
    .toLocaleLowerCase('ru')
    .replace(/ё/gu, 'е')
    .replace(/[^\p{L}\p{N}+#]+/gu, '');
const names = (text: string): string[] =>
  text
    .split(/[,;\n]/u)
    .map((name) => name.trim().slice(0, LABEL_MAX))
    .filter(Boolean);

const insertedAt = <T>(list: readonly T[], at: number, value: T): T[] => [
  ...list.slice(0, at),
  value,
  ...list.slice(at),
];

/** Строки, которые кандидат оставил, с его правками; без нового места не вносятся и его строки. */
export function acceptedLines(
  content: Pick<PackageContent, 'lines'>,
  decision: ProfilePackageDecision,
): PackageLine[] {
  const known = new Set(content.lines.map((line) => line.id));
  if (
    [...decision.excluded, ...decision.edits.map((edit) => edit.id)].some((id) => !known.has(id))
  ) {
    throw new InvalidPackageEditError('unknown_line');
  }
  const excluded = new Set(decision.excluded);
  const edits = new Map(decision.edits.map((edit) => [edit.id, edit.text.trim()]));
  return content.lines
    .filter((line) => !excluded.has(line.id) && !(line.dependsOn && excluded.has(line.dependsOn)))
    .map((line) => {
      const text = edits.get(line.id);
      if (text === undefined || line.kind === 'remove') return line;
      if (!text) throw new InvalidPackageEditError('empty_line');
      if (line.kind === 'teamSize' && !/[1-9]/u.test(text)) {
        throw new InvalidPackageEditError('team_size');
      }
      return text === line.text ? line : { ...line, text, original: line.original ?? line.text };
    });
}

/**
 * `present` — в профиле это уже есть: пока пакет ждал, кандидат внёс то же сам. `skipped` — внести
 * некуда или кандидат успел написать здесь своё: его правка новее пакета.
 */
type Outcome = 'written' | 'present' | 'skipped';

const factsOf = (line: PackageLine): string[] => [
  ...line.sourceFactIds,
  ...(line.replacesMemoryIds ?? []),
];

function linkedMemoryIds(draft: ResumeDraft): Set<string> {
  return new Set(
    draft.experience.flatMap((entry) => [entry.chronologyMemoryId, ...entry.bulletMemoryIds]),
  );
}

class PackageWriter {
  private readonly memories: PackageMemory[] = [];
  private readonly superseded = new Set<string>();
  /** Строки профиля, вместо которых встали новые. */
  private readonly replaced = new Set<string>();
  /** Факты строк, которые не внесены: они остаются в памяти, иначе сказанное пропало бы. */
  private readonly kept = new Set<string>();
  private readonly written: ProfilePackageWrittenLine[] = [];
  /** Строка нового места → id места в профиле. */
  private readonly newPlaces = new Map<string, string>();

  constructor(
    private draft: ResumeDraft,
    private readonly statements: ReadonlyMap<string, string>,
    private readonly newId: () => string,
    private readonly now: string,
  ) {}

  run(content: PackageContent, lines: readonly PackageLine[]): AppliedPackage {
    const accepted = new Set(lines.map((line) => line.id));
    for (const line of content.lines) {
      if (!accepted.has(line.id)) factsOf(line).forEach((id) => this.kept.add(id));
    }
    content.keptFactIds?.forEach((id) => this.kept.add(id));
    for (const line of lines) {
      const outcome = this.write(line);
      if (outcome === 'written') {
        const { kind, group } = line;
        const text = kind === 'remove' ? (line.previous ?? '') : line.text;
        this.written.push({ kind, group, text });
      }
      const facts = outcome === 'skipped' ? this.kept : this.superseded;
      factsOf(line).forEach((id) => facts.add(id));
    }
    if (lines.length > 0) content.droppedFactIds.forEach((id) => this.superseded.add(id));
    const linked = linkedMemoryIds(this.draft);
    const leaves = (id: string) => !this.kept.has(id) && !linked.has(id);
    return {
      draft: this.draft,
      memories: this.memories,
      supersededFactIds: [...this.superseded].filter(leaves),
      replacedFactIds: [...this.replaced, ...this.wordsBehind(this.replaced, linked)].filter(
        leaves,
      ),
      written: this.written,
    };
  }

  private write(line: PackageLine): Outcome {
    switch (line.kind) {
      case 'about':
        return this.about(line);
      case 'place':
        return this.place(line);
      case 'result':
        return this.result(line);
      case 'teamSize':
        return this.teamSize(line);
      case 'tools':
        return this.changePlace(line, (entry) => ({
          ...entry,
          skills: withNames(entry.skills ?? [], names(line.text)).slice(0, MAX_PLACE_TOOLS),
        }));
      case 'project':
        return this.project(line);
      case 'skill':
        return this.skill(line);
      case 'wish':
        this.remember(line, line.text, 'preference', line.wishKind ?? 'preference');
        return 'written';
      case 'remove':
        return this.removeLines(line);
    }
  }

  private remember(
    line: PackageLine,
    statement: string,
    kind: PackageMemory['kind'] = 'fact',
    domain: PackageMemory['domain'] = 'responsibility',
  ): string {
    const id = this.newId();
    this.memories.push({ id, statement, kind, domain, sourceFactIds: line.sourceFactIds });
    return id;
  }

  private teamSize(line: PackageLine): Outcome {
    const size = this.placeOf(line)?.teamSize;
    if (size && String(size) !== line.previous && String(size) !== line.text) return 'skipped';
    const teamSize = Number(/\d+/u.exec(line.text.replace(/\s/gu, ''))?.[0]);
    return this.changePlace(line, (entry) => ({ ...entry, teamSize }));
  }

  private about(line: PackageLine): Outcome {
    const current = this.draft.candidate.about ?? '';
    const about = nextAbout(current, line);
    if (about === current) return 'present';
    if (about.length > PROFILE_ABOUT_MAX) return 'skipped';
    const { aboutMemoryId: _imported, ...candidate } = this.draft.candidate;
    this.draft = {
      ...this.draft,
      candidate: { ...candidate, about, aboutOrigin: { kind: 'consultant', at: this.now } },
    };
    return 'written';
  }

  private place(line: PackageLine): Outcome {
    if (this.draft.experience.length >= MAX_PLACES) return 'skipped';
    // Поправленный текст строки «Должность · Компания» сильнее прежних полей.
    const [title, employer] = line.text.includes(' · ')
      ? line.text.split(' · ').map((part) => part.trim())
      : line.fields?.employer
        ? [line.fields.title ? line.text : '', line.fields.title ? line.fields.employer : line.text]
        : [line.text, ''];
    const twin = this.draft.experience.find((place) => samePlace(place, title, employer, line));
    if (twin) {
      this.newPlaces.set(line.id, twin.id);
      return 'present';
    }
    const id = `exp-${this.newId().slice(0, 12)}`;
    const entry: ResumeExperienceInput = {
      id,
      chronologyMemoryId: '',
      ...(title ? { title: title.slice(0, LABEL_MAX) } : {}),
      ...(employer ? { employer: employer.slice(0, LABEL_MAX) } : {}),
      ...(line.fields?.startDate ? { startDate: line.fields.startDate } : {}),
      ...(line.fields?.endDate ? { endDate: line.fields.endDate } : {}),
      current: line.fields?.current ?? false,
      bulletMemoryIds: [],
    };
    const chronologyMemoryId = this.remember(line, experienceStatement(entry) ?? line.text);
    this.newPlaces.set(line.id, id);
    this.draft = {
      ...this.draft,
      experience: placedByDate(this.draft.experience, { ...entry, chronologyMemoryId }),
    };
    return 'written';
  }

  /** Записи, вместо которых встаёт строка. Ту, что кандидат успел поправить, пакет не трогает. */
  private untouched(line: PackageLine): Set<string> {
    const before = (line.previous ?? '').split('\n');
    return new Set(
      (line.replacesMemoryIds ?? []).filter((id) => before.includes(this.statements.get(id) ?? '')),
    );
  }

  private removeLines(line: PackageLine): Outcome {
    const removed = this.untouched(line);
    if (removed.size === 0) return 'skipped';
    return this.changePlace(line, (entry) => ({
      ...entry,
      bulletMemoryIds: entry.bulletMemoryIds.filter((id) => !removed.has(id)),
    }));
  }

  private result(line: PackageLine): Outcome {
    const entry = this.placeOf(line);
    if (!entry) return 'skipped';
    const replaced = this.untouched(line);
    const stays = entry.bulletMemoryIds.filter((id) => !replaced.has(id));
    const twin = stays.some((id) => saysTheSame(this.statements.get(id) ?? '', line.text));
    if (!twin && stays.length >= MAX_BULLETS_PER_PLACE) return 'skipped';
    this.takeFromOthers(entry.id, replaced);
    if (twin) return 'present';
    const memoryId = this.remember(line, line.text);
    const at = entry.bulletMemoryIds.findIndex((id) => replaced.has(id));
    const bullets = at < 0 ? [...stays, memoryId] : insertedAt(stays, at, memoryId);
    return this.changePlace(line, (place) => ({ ...place, bulletMemoryIds: bullets }));
  }

  /** Слова, из которых консультант написал ушедшие строки: под прежним местом им больше не стоять. */
  private wordsBehind(gone: ReadonlySet<string>, linked: ReadonlySet<string>): string[] {
    const bullets = (this.draft.factRewrites ?? []).flatMap((rewrite) => rewrite.bullets);
    const sources = (ids: ReadonlySet<string>) =>
      bullets.filter(({ memoryId }) => ids.has(memoryId)).flatMap((item) => item.sourceFactIds);
    const live = new Set(sources(linked));
    return sources(gone).filter((id) => !live.has(id));
  }

  /** Результат перешёл к другому месту: на прежнем он не остаётся. */
  private takeFromOthers(placeId: string, moved: ReadonlySet<string>): void {
    moved.forEach((id) => this.replaced.add(id));
    this.draft = {
      ...this.draft,
      experience: this.draft.experience.map((place) =>
        place.id === placeId || !place.bulletMemoryIds.some((id) => moved.has(id))
          ? place
          : { ...place, bulletMemoryIds: place.bulletMemoryIds.filter((id) => !moved.has(id)) },
      ),
    };
  }

  private placeOf(line: PackageLine): ResumeExperienceInput | undefined {
    const id = this.newPlaces.get(line.experienceId ?? '') ?? line.experienceId;
    return this.draft.experience.find((entry) => entry.id === id);
  }

  private changePlace(
    line: PackageLine,
    change: (entry: ResumeExperienceInput) => ResumeExperienceInput,
  ): Outcome {
    const target = this.placeOf(line);
    if (!target) return 'skipped';
    const next = change(target);
    if (JSON.stringify(next) === JSON.stringify(target)) return 'present';
    this.draft = {
      ...this.draft,
      experience: this.draft.experience.map((entry) => (entry.id === target.id ? next : entry)),
    };
    return 'written';
  }

  private project(line: PackageLine): Outcome {
    const projects = this.draft.projects ?? [];
    const { name = line.group, employer, url, startDate, endDate, current } = line.fields ?? {};
    const known = projects.find(
      (project) => project.id === line.projectId || nameKey(project.name) === nameKey(name),
    );
    if (!known && (line.projectId || projects.length >= MAX_PROJECTS)) return 'skipped';
    if (known?.description === line.text) return 'present';
    if (known?.description && known.description !== line.previous) return 'skipped';
    const base: ResumeProjectInput = known ?? { id: `proj-${this.newId().slice(0, 12)}`, name };
    const next: ResumeProjectInput = {
      ...base,
      description: line.text,
      ...(employer ? { employer } : {}),
      ...(url && !base.url ? { url } : {}),
      ...(startDate && !base.startDate ? { startDate } : {}),
      ...(endDate && !base.endDate && !base.current ? { endDate } : {}),
      ...(current && !base.endDate && base.current === undefined ? { current } : {}),
    };
    this.draft = {
      ...this.draft,
      projects: known
        ? projects.map((project) => (project === known ? next : project))
        : [...projects, next],
    };
    return 'written';
  }

  private skill(line: PackageLine): Outcome {
    const skills = this.draft.skills ?? [];
    const key = nameKey(line.text);
    if (skills.some((skill) => nameKey(skill.name) === key)) return 'present';
    if (skills.length >= MAX_SKILLS) return 'skipped';
    const id = `skill-${this.newId().slice(0, 12)}`;
    this.draft = {
      ...this.draft,
      skills: [...skills, { id, name: line.text.slice(0, LABEL_MAX) }],
    };
    return 'written';
  }
}

/** Место уже заведено: руками, соседним пакетом или осталось после отмены. */
function samePlace(
  place: ResumeExperienceInput,
  title: string | undefined,
  employer: string | undefined,
  { fields }: PackageLine,
): boolean {
  const dates = !place.startDate || !fields?.startDate || place.startDate === fields.startDate;
  return (
    dates &&
    nameKey(place.employer ?? '') === nameKey(employer ?? '') &&
    nameKey(place.title ?? '') === nameKey(title ?? '')
  );
}

function withNames(have: readonly string[], added: readonly string[]): string[] {
  const keys = new Set(have.map(nameKey));
  return [...have, ...added.filter((name) => !keys.has(nameKey(name)))];
}

/** Пустые строки между абзацами в пакет не попадают, правкой кандидата они не считаются. */
const asParagraphs = (text: string): string =>
  text
    .split('\n')
    .map((part) => part.trim())
    .filter(Boolean)
    .join('\n');

const RETOLD_SHARE = 0.6;

/** Абзац уже говорит то же: соседний пакет успел внести почти такой же текст. */
function retells(own: string, text: string): boolean {
  const words = (value: string) => new Set(value.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []);
  const [have, said] = [words(own), words(text)];
  return (
    said.size > 0 && [...said].filter((word) => have.has(word)).length >= said.size * RETOLD_SHARE
  );
}

/** «О себе» после внесения строки. */
export function nextAbout(current: string, line: PackageLine): string {
  if (
    line.aboutMode === 'all' &&
    (!current || asParagraphs(current) === asParagraphs(line.previous ?? ''))
  )
    return line.text;
  const paragraphs = current.split('\n');
  const at =
    line.aboutMode === 'paragraph'
      ? paragraphs.findIndex((paragraph) => paragraph.trim() === line.previous)
      : -1;
  if (at < 0 && line.aboutMode !== 'add' && paragraphs.some((own) => retells(own, line.text)))
    return current;
  // Текст успел измениться: чужую правку не затираем, новый текст встаёт рядом.
  return at < 0
    ? [current.trimEnd(), line.text].filter(Boolean).join('\n')
    : paragraphs.map((paragraph, index) => (index === at ? line.text : paragraph)).join('\n');
}

/** Текущее место встаёт первым, прошлое — перед первым, что началось раньше него. */
function placedByDate(
  experience: readonly ResumeExperienceInput[],
  entry: ResumeExperienceInput,
): ResumeExperienceInput[] {
  const at = entry.current
    ? 0
    : experience.findIndex(
        (place) => !place.current && (place.startDate ?? '') < (entry.startDate ?? ''),
      );
  return insertedAt(experience, at < 0 ? experience.length : at, entry);
}

/** Решение принято здесь: прежние больше не действуют и после «Вернуть» не возвращаются. */
function settled(line: PackageLine): PackageLine {
  const { continues: _continues, kept: _kept, ...own } = line;
  return own;
}

/** Решение, ещё не внесённое: строки ждут такими, какими кандидат их оставил. */
export function draftedContent(
  content: PackageContent,
  { excluded, edits }: ProfilePackageDecision,
): PackageContent {
  const known = new Set(content.lines.map((line) => line.id));
  if ([...excluded, ...edits.map(({ id }) => id)].some((id) => !known.has(id)))
    throw new InvalidPackageEditError('unknown_line');
  const off = new Set(excluded);
  const texts = new Map(edits.map(({ id, text }) => [id, text]));
  const lines = content.lines.map(({ kept: _kept, ...line }) => {
    const text = texts.get(line.id);
    const kept = {
      ...(off.has(line.id) ? { off: true } : {}),
      ...(text === undefined ? {} : { text }),
    };
    return Object.keys(kept).length > 0 ? { ...line, kept } : line;
  });
  return { ...content, lines };
}

/** Что остаётся в пакете после внесения: принятые строки и факты, которые снимать нельзя. */
export function acceptedContent(
  content: PackageContent,
  decision: ProfilePackageDecision,
): PackageContent {
  const lines = acceptedLines(content, decision);
  const accepted = new Set(lines.map((line) => line.id));
  const excluded = content.lines.filter((line) => !accepted.has(line.id));
  const kept = new Set([...(content.keptFactIds ?? []), ...excluded.flatMap(factsOf)]);
  const excludedLines = excluded.map((line) => ({ ...settled(line), kept: { off: true } }));
  return { ...content, lines: lines.map(settled), keptFactIds: [...kept], excludedLines };
}

/** «Вернуть»: тот же список, что был до внесения, исключённые строки в нём выключены. */
export function restoredContent(content: PackageContent): PackageContent {
  const { excludedLines = [], ...rest } = content;
  if (excludedLines.length === 0) return content;
  const place = (line: PackageLine) => Number(line.id.slice(1));
  const back = new Set(excludedLines.flatMap(factsOf));
  return {
    ...rest,
    lines: [...content.lines, ...excludedLines].sort((a, b) => place(a) - place(b)),
    // Включат строку снова — её сырые записи уйдут вместе с ней.
    keptFactIds: (content.keptFactIds ?? []).filter((id) => !back.has(id)),
  };
}

export function applyPackage(input: {
  readonly draft: ResumeDraft;
  readonly content: PackageContent;
  readonly decision: ProfilePackageDecision;
  readonly statements: ReadonlyMap<string, string>;
  readonly newId: () => string;
  readonly now: string;
}): AppliedPackage {
  const lines = acceptedLines(input.content, input.decision);
  const writer = new PackageWriter(input.draft, input.statements, input.newId, input.now);
  return writer.run(input.content, lines);
}

type AboutLink = Pick<ResumeCandidateInput, 'aboutMemoryId' | 'aboutOrigin'>;

/** Что вернуть при отмене пакета. */
export interface PackageUndo {
  readonly changes: readonly ProfileValueChange[];
  readonly aboutLink: AboutLink;
}

export function packageUndo(before: ResumeDraft, after: ResumeDraft): PackageUndo {
  const { aboutMemoryId, aboutOrigin } = before.candidate;
  return {
    changes: diffProfileDrafts(before, after),
    aboutLink: {
      ...(aboutMemoryId ? { aboutMemoryId } : {}),
      ...(aboutOrigin ? { aboutOrigin } : {}),
    },
  };
}

type Item = { readonly id: string } & Record<string, unknown>;

const parsed = (value: string): Item | null => (value ? (JSON.parse(value) as Item) : null);
const same = (left: unknown, right: unknown): boolean =>
  JSON.stringify(left) === JSON.stringify(right);
const isList = (value: unknown): value is readonly unknown[] => Array.isArray(value);

/** Список после отмены: добавленное пакетом уходит, убранное возвращается, чужое остаётся. */
function undoneList(
  was: readonly unknown[],
  now: readonly unknown[],
  current: readonly unknown[],
  edited: ReadonlySet<unknown>,
): unknown[] {
  const kept = current.filter(
    (value) => was.includes(value) || !now.includes(value) || edited.has(value),
  );
  return was.reduce<unknown[]>((list, value, index) => {
    if (now.includes(value) || list.includes(value)) return list;
    const next = was.slice(index + 1).find((item) => list.includes(item));
    return next === undefined ? [...list, value] : insertedAt(list, list.indexOf(next), value);
  }, kept);
}

/** Поля, которые кандидат после внесения не трогал, возвращаются; его правки остаются. */
function undoneItem(
  was: Item | null,
  now: Item,
  current: Item,
  edited: ReadonlySet<unknown>,
): Item | null {
  const touched = Object.values(current).some(
    (value) => isList(value) && value.some((id) => edited.has(id)),
  );
  if (!touched && same(sortedItem(current), sortedItem(now))) return was;
  const base: Item = was ?? { id: now.id };
  const keys = [...new Set([...Object.keys(base), ...Object.keys(now), ...Object.keys(current)])];
  const entries = keys.flatMap((key): [string, unknown][] => {
    const [before, applied, value] = [base[key], now[key], current[key]];
    if (isList(applied) && isList(value)) {
      return [[key, undoneList(isList(before) ? before : [], applied, value, edited)]];
    }
    // Место, которое кандидат успел дополнить сам, остаётся с названием и датами.
    const restored = was && same(applied, value) ? before : value;
    return restored === undefined ? [] : [[key, restored]];
  });
  return Object.fromEntries(entries) as Item;
}

const sortedItem = (item: Item) =>
  Object.entries(item).sort(([left], [right]) => left.localeCompare(right));

/**
 * Отмена пакета целиком. Правки, которые кандидат сделал после внесения, остаются;
 * `edited` — строки пакета, текст которых он успел поправить.
 */
export function undoPackage(
  draft: ResumeDraft,
  undo: PackageUndo,
  edited: ReadonlySet<string> = new Set(),
): ResumeDraft {
  return undo.changes.reduce<ResumeDraft>((current, change) => {
    if (change.section === 'about') return undoneAbout(current, change, undo.aboutLink);
    if (!change.itemId) return current;
    const section = change.section as 'experience';
    const items = (current[section] ?? []) as unknown as readonly Item[];
    const [was, now] = [parsed(change.previous), parsed(change.applied)];
    if (!now) return current;
    const next = items.flatMap((item) => {
      if (item.id !== change.itemId) return [item];
      const undone = undoneItem(was, now, item, edited);
      return undone ? [undone] : [];
    });
    return { ...current, [section]: next } as unknown as ResumeDraft;
  }, draft);
}

function undoneAbout(draft: ResumeDraft, change: ProfileValueChange, link: AboutLink): ResumeDraft {
  const { about, aboutMemoryId: _id, aboutOrigin: _origin, ...candidate } = draft.candidate;
  if (about !== change.applied) return draft;
  return {
    ...draft,
    candidate: { ...candidate, ...(change.previous ? { about: change.previous } : {}), ...link },
  };
}
