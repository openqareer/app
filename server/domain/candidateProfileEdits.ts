import type { ProfileValueChange } from './profileChangeDiff';
import { isInternalField } from './profileChangeDiff';
import type { ResumeExperienceInput } from './resumeDraft';
import { matchKey, nameKey, sameName, yearOf } from './resumeGroundingText';

/** Одна запись «Истории изменений»; порядок — от старых к новым, отменённых нет. */
export interface ProfileEdit extends Omit<ProfileValueChange, 'label'> {
  readonly byCandidate: boolean;
}

export type ProfileItem = { readonly id: string } & Readonly<Record<string, unknown>>;

/** Чьё последнее слово о записи профиля: полях, строках и самом её присутствии. */
export interface ItemEdits {
  /** Поля, последнее значение которых поставил кандидат. */
  readonly fields: ReadonlySet<string>;
  /** Строки, которые кандидат добавил или убрал последним. */
  readonly addedLines: ReadonlySet<string>;
  readonly removedLines: ReadonlySet<string>;
  readonly createdByCandidate: boolean;
  readonly removedByCandidate: boolean;
  /** Запись увёл новый файл: вернётся из источника — вернутся и правки кандидата. */
  readonly lostToImport: boolean;
  /** Номер правки, которой импорт увёл запись: позже увели — новее сведения. */
  readonly lostAt: number;
  /** Прежние редакции записи: по ним источник узнаёт переименованное и удалённое. */
  readonly versions: readonly ProfileItem[];
}

export interface CandidateEdits {
  readonly texts: ReadonlySet<string>;
  readonly items: ReadonlyMap<string, ReadonlyMap<string, ItemEdits>>;
}

const NOTHING: ItemEdits = {
  fields: new Set(),
  addedLines: new Set(),
  removedLines: new Set(),
  createdByCandidate: false,
  removedByCandidate: false,
  lostToImport: false,
  lostAt: -1,
  versions: [],
};

export function parsedItem(value: string): ProfileItem | undefined {
  if (!value.startsWith('{')) return undefined;
  try {
    return JSON.parse(value) as ProfileItem;
  } catch {
    // Старые записи консультанта хранят текст поля, а не запись целиком.
    return undefined;
  }
}

const changed = (left: unknown, right: unknown) => JSON.stringify(left) !== JSON.stringify(right);

/** Строки места: пункты и описание. */
export function lineIds(item: ProfileItem | undefined): string[] {
  const bullets = (item?.bulletMemoryIds ?? []) as readonly string[];
  const description = item?.descriptionMemoryId as string | undefined;
  return description ? [...bullets, description] : [...bullets];
}

function changedFields(was: ProfileItem | undefined, now: ProfileItem | undefined): string[] {
  const keys = new Set([...Object.keys(was ?? {}), ...Object.keys(now ?? {})]);
  return [...keys].filter(
    (key) =>
      key !== 'id' &&
      key !== 'bulletMemoryIds' &&
      !isInternalField(key) &&
      changed(was?.[key], now?.[key]),
  );
}

/** Множество после правки: своё добавлено, остальное из `touched` снято. */
function withOwner(
  current: ReadonlySet<string>,
  touched: readonly string[],
  own: boolean,
): ReadonlySet<string> {
  const rest = [...current].filter((value) => !touched.includes(value));
  return new Set(own ? [...rest, ...touched] : rest);
}

function afterEdit(state: ItemEdits, edit: ProfileEdit, order: number): ItemEdits {
  const now = parsedItem(edit.applied);
  const before = parsedItem(edit.previous);
  if (!before && !now) return state;
  if (!now && !edit.byCandidate) {
    const versions = before ? [...state.versions, before] : state.versions;
    return { ...state, lostToImport: true, lostAt: order, versions };
  }
  // Вернувшаяся из источника запись сравнивается с той, которую он же и увёл.
  const was = before ?? (state.lostToImport ? state.versions.at(-1) : undefined);
  const next = afterChange(state, was, now, edit.byCandidate);
  // Запись, которую кандидат сам вернул, держится как вписанная им.
  return !before && edit.byCandidate ? { ...next, createdByCandidate: true } : next;
}

function afterChange(
  state: ItemEdits,
  was: ProfileItem | undefined,
  now: ProfileItem | undefined,
  own: boolean,
): ItemEdits {
  const [linesWas, linesNow] = [lineIds(was), lineIds(now)];
  const added = linesNow.filter((id) => !linesWas.includes(id));
  const removed = linesWas.filter((id) => !linesNow.includes(id));
  return {
    fields: withOwner(state.fields, changedFields(was, now), own),
    addedLines: withOwner(withOwner(state.addedLines, removed, false), added, own),
    removedLines: withOwner(withOwner(state.removedLines, added, false), removed, own),
    createdByCandidate: was ? state.createdByCandidate : own,
    removedByCandidate: !now && own,
    lostToImport: false,
    lostAt: state.lostAt,
    versions: [...state.versions, ...[was, now].filter((item) => item !== undefined)],
  };
}

/** Кандидат вписал убранное заново: прежнее удаление больше ничего не держит. */
function addedAgain(edit: ProfileEdit, section: ReadonlyMap<string, ItemEdits>): [string, ItemEdits][] {
  const now = edit.byCandidate && !edit.previous.trim() ? parsedItem(edit.applied) : undefined;
  if (!now) return [];
  return [...section].filter(
    ([, state]) => state.removedByCandidate && state.versions.some((version) => sameItem(edit.section, now, version)),
  );
}

export function candidateEditsOf(edits: readonly ProfileEdit[]): CandidateEdits {
  const texts = new Set<string>();
  const items = new Map<string, Map<string, ItemEdits>>();
  for (const [order, edit] of edits.entries()) {
    if (edit.itemId === null) {
      if (edit.byCandidate) texts.add(edit.section);
      else texts.delete(edit.section);
      continue;
    }
    const section = items.get(edit.section) ?? new Map<string, ItemEdits>();
    section.set(edit.itemId, afterEdit(section.get(edit.itemId) ?? NOTHING, edit, order));
    for (const [id, state] of addedAgain(edit, section)) section.set(id, { ...state, removedByCandidate: false });
    items.set(edit.section, section);
  }
  return { texts, items };
}

const textOf = (value: unknown) => (typeof value === 'string' ? value : '');
const sameText = (left: unknown, right: unknown) =>
  matchKey(textOf(left)).trim() !== '' && matchKey(textOf(left)) === matchKey(textOf(right));

function samePlace(a: ResumeExperienceInput, b: ResumeExperienceInput): boolean {
  // Компании нет ни там, ни там: место узнаётся по должности.
  const unnamed = !a.employer?.trim() && !b.employer?.trim();
  if (!unnamed && !sameName(a.employer, b.employer)) return false;
  if (!unnamed && a.startDate && a.startDate === b.startDate) return true;
  const [from, to] = [yearOf(a.startDate), yearOf(b.startDate)];
  return sameText(a.title, b.title) && (!from || !to || from === to);
}

/** Одна и та же запись раздела в двух редакциях. */
export function sameItem(section: string, left: ProfileItem, right: ProfileItem): boolean {
  // Тест и рекомендация в журнале — след: отпечаток и год.
  if (typeof left.key === 'string') {
    return left.key === right.key && String(left.year ?? '') === String(right.year ?? '');
  }
  if (section === 'experience') {
    return samePlace(...([left, right] as unknown as Parameters<typeof samePlace>));
  }
  if (section === 'education') {
    return (
      sameText(left.institution, right.institution) &&
      (!left.qualification || !right.qualification || sameText(left.qualification, right.qualification))
    );
  }
  const [a, b] = [left.name ?? left.title, right.name ?? right.title];
  if (section === 'skills' && nameKey(textOf(a)) !== nameKey(textOf(b))) return false;
  return sameText(a, b);
}
