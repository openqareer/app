import type {
  ProfilePackageDecision,
  ProfilePackageLineKind,
  ProfilePackageLineView,
  ProfilePackageNoRoom,
  ProfilePackageUndone,
  ProfilePackageView,
} from '../../../../shared/profilePackage';
import { t } from '../../../../shared/i18n/t';
import { keepUnits } from '../kit/keepUnits';
import { teamLabel } from '../profile/profileModel';
import type { ChatMessage } from './model';

export interface PackageSection {
  readonly key: string;
  readonly title: string;
  readonly kind: ProfilePackageLineKind;
  readonly lines: readonly ProfilePackageLineView[];
}

function sectionTitle({ kind, group }: ProfilePackageLineView): string {
  switch (kind) {
    case 'about':
      return t('О себе');
    case 'place':
      return t('{group} · новое место', { group });
    case 'result':
      return t('{group} · результаты', { group });
    case 'teamSize':
      return t('{group} · команда', { group });
    case 'tools':
      return t('{group} · инструменты', { group });
    case 'project':
      return t('Проекты');
    case 'skill':
      return t('Навыки');
    case 'wish':
      return t('Пожелания');
    case 'remove':
      return t('{group} · убрать', { group });
  }
}

/** Строки по разделам профиля в том порядке, в каком их собрал консультант. */
export function packageSections(lines: readonly ProfilePackageLineView[]): PackageSection[] {
  const sections = new Map<string, PackageSection>();
  for (const line of lines) {
    const title = sectionTitle(line);
    const key = `${line.kind}:${title}`;
    const known = sections.get(key);
    sections.set(key, { key, title, kind: line.kind, lines: [...(known?.lines ?? []), line] });
  }
  return [...sections.values()];
}

/** Размер команды приходит числом: «18» → «18 человек». */
export function lineText(kind: ProfilePackageLineKind, text: string): string {
  const size = kind === 'teamSize' ? Number(text.trim()) : Number.NaN;
  return keepUnits((Number.isInteger(size) ? teamLabel(size) : null) ?? text);
}

/** Решение кандидата по строкам до внесения. */
export interface PackageDraft {
  readonly excluded: ReadonlySet<string>;
  readonly edits: ReadonlyMap<string, string>;
}

export interface LineDecision {
  readonly off: boolean;
  /** Поправленный текст; пусто — текст консультанта. */
  readonly text?: string;
}

/** Решения по строкам всех пакетов разговора, ключ — `пакет:строка`. */
export type PackageDecisions = ReadonlyMap<string, LineDecision>;

const lineKey = (packageId: string, lineId: string): string => `${packageId}:${lineId}`;

/**
 * Выбор кандидата в пакете. Чего он здесь ещё не трогал, берётся из прежнего пакета, строку которого
 * эта продолжает: второй рассказ не отменяет решённого.
 */
export function draftOf(
  { id, lines }: Pick<ProfilePackageView, 'id' | 'lines'>,
  decisions: PackageDecisions,
): PackageDraft {
  const excluded = new Set<string>();
  const edits = new Map<string, string>();
  for (const line of lines) {
    const own = decisions.get(lineKey(id, line.id));
    const earlier = line.continues?.map((key) => decisions.get(key)).find(Boolean) ?? line.kept;
    const { off, text } = own ?? earlier ?? {};
    if (off) excluded.add(line.id);
    // Недописанная правка прежней карточки не мешает внести новую.
    if (text !== undefined && (own || canSave(line.kind, text))) edits.set(line.id, text);
  }
  return { excluded, edits };
}

export function withDraft(
  { id, lines }: Pick<ProfilePackageView, 'id' | 'lines'>,
  draft: PackageDraft,
  decisions: PackageDecisions,
): PackageDecisions {
  const next = new Map(decisions);
  for (const line of lines) {
    const text = draft.edits.get(line.id);
    next.set(lineKey(id, line.id), {
      off: draft.excluded.has(line.id),
      ...(text === undefined ? {} : { text }),
    });
  }
  return next;
}

/** Строка нового места исключена — всё, что стоит под ним, тоже не вносится. */
export const isOff = ({ id, dependsOn }: ProfilePackageLineView, draft: PackageDraft): boolean =>
  draft.excluded.has(id) || (dependsOn !== undefined && draft.excluded.has(dependsOn));

/** Включённая строка возвращает и своё место: без него её внести нельзя. */
export function toggled(line: ProfilePackageLineView, draft: PackageDraft): PackageDraft {
  const excluded = new Set(draft.excluded);
  if (isOff(line, draft)) {
    excluded.delete(line.id);
    if (line.dependsOn) excluded.delete(line.dependsOn);
  } else excluded.add(line.id);
  return { ...draft, excluded };
}

/** `undefined` возвращает текст консультанта. */
export function withEdit(id: string, text: string | undefined, draft: PackageDraft): PackageDraft {
  const edits = new Map(draft.edits);
  if (text === undefined) edits.delete(id);
  else edits.set(id, text);
  return { ...draft, edits };
}

/** У команды нужна цифра: словами размер в профиль не встанет. */
export const canSave = (kind: ProfilePackageLineKind, text: string): boolean =>
  kind === 'teamSize' ? /[1-9]/u.test(text) : text.trim().length > 0;

/** Все оставленные строки можно внести: пустую или команду без числа сервер не примет. */
export const canApply = (
  lines: readonly ProfilePackageLineView[],
  draft: PackageDraft,
): boolean => {
  const kept = lines.filter((line) => !isOff(line, draft));
  return (
    kept.length > 0 &&
    kept.every(({ id, kind }) => !draft.edits.has(id) || canSave(kind, draft.edits.get(id)!))
  );
};

export function decisionOf(
  lines: readonly ProfilePackageLineView[],
  draft: PackageDraft,
): ProfilePackageDecision {
  const kept = new Set(lines.filter((line) => !isOff(line, draft)).map(({ id }) => id));
  return {
    excluded: lines.filter(({ id }) => !kept.has(id)).map(({ id }) => id),
    edits: [...draft.edits].flatMap(([id, text]) =>
      kept.has(id) ? [{ id, text: text.trim() }] : [],
    ),
  };
}

export interface PlacedPackages {
  /** Пакет стоит под ответом на рассказ, а пока ответа нет — под самим рассказом. */
  readonly after: ReadonlyMap<string, ProfilePackageView>;
  /** Вопрос о сроке и то, чему не хватило места, — строка этого же ответа. */
  readonly questions: ReadonlyMap<string, string>;
}

const NAMED_LEFT = 5;

function leftOut(texts: readonly string[]): string {
  const named = texts
    .slice(0, NAMED_LEFT)
    .map((text) => text.replace(/[.\s]+$/u, ''))
    .join('; ');
  const count = texts.length - NAMED_LEFT;
  return count > 0 ? t('{named} и ещё {count}', { named, count }) : named;
}

/** Новое, которому не хватило места: консультант называет его, иначе кандидат пропажу не заметит. */
function roomNote({ where, group, texts }: ProfilePackageNoRoom): string {
  const left = leftOut(texts);
  switch (where) {
    case 'about':
      return t(
        'В «О себе» больше нет места, туда не вошло: {left}. Сократите раздел и напишите мне об этом ещё раз.',
        { left },
      );
    case 'project':
      return t(
        'В описании проекта «{group}» больше нет места, туда не вошло: {left}. Сократите описание и напишите мне об этом ещё раз.',
        { group, left },
      );
    case 'package':
      return t(
        'В карточке больше нет места, в неё не вошло: {left}. Внесите эти правки и напишите мне об остальном ещё раз.',
        { left },
      );
  }
}

/** Просьба, которую карточка не выполняет: консультант называет её и говорит, где это сделать. */
const undoneNote = ({ where, text }: ProfilePackageUndone): string => {
  const asked = text.replace(/[.\s]+$/u, '');
  return where === 'place'
    ? t(
        'Не внесено: «{asked}». Должность, название и даты места работы исправьте в «Профиле», в разделе «Опыт».',
        { asked },
      )
    : t('Не внесено: «{asked}». Исправьте это в «Профиле».', { asked });
};

const roomNotes = ({ noRoom = [], undone = [], status }: ProfilePackageView): string[] =>
  status === 'proposed' || status === 'applied'
    ? [...undone.map(undoneNote), ...noRoom.map(roomNote)]
    : [];

export function placePackages(
  messages: readonly ChatMessage[],
  packages: readonly ProfilePackageView[],
): PlacedPackages {
  const after = new Map<string, ProfilePackageView>();
  const questions = new Map<string, string>();
  for (const item of packages) {
    const told = messages.findIndex(({ id }) => id === item.messageId);
    if (told < 0) continue;
    const next = messages[told + 1];
    const reply = next?.role === 'assistant' ? next : undefined;
    after.set((reply ?? messages[told]!).id, item);
    const said = item.status === 'dismissed' ? [] : [item.clarify, ...roomNotes(item)];
    const text = said.filter(Boolean).join('\n\n');
    if (reply && text) questions.set(reply.id, text);
  }
  return { after, questions };
}

export function readPackages(value: unknown): ProfilePackageView[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is ProfilePackageView =>
      Boolean(item) &&
      typeof item === 'object' &&
      typeof (item as ProfilePackageView).id === 'string' &&
      typeof (item as ProfilePackageView).messageId === 'string' &&
      Array.isArray((item as ProfilePackageView).messageIds) &&
      Array.isArray((item as ProfilePackageView).lines),
  );
}
