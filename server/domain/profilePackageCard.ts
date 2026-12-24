import { PROFILE_PACKAGE_MAX_LINES, PROFILE_PACKAGE_TEXT_MAX } from '../../shared/profilePackage';
import type { CheckedContent, PackageLine } from './profilePackage';
import { matchLines, sourceMark } from './profilePackageContinuity';
import { RETOLD_SHARE, saysTheSame } from './textStems';
import {
  measuresOf,
  named,
  newsIn,
  updated,
  withdrawn,
  type Measure,
} from './profilePackageMeasures';
import type { PackageOutput } from './profilePackagePrompt';
import type { PackageCardLine, PackageRequest } from './profilePackageRequest';
import { sentencesOf } from './profilePackageSources';

/**
 * Дополненный рассказ собирается на основе прежней карточки. Модель может пересказать правку без
 * её числа или срока: здесь такая потеря находится, а прежняя строка возвращается целиком.
 */
export interface CardLoss {
  readonly card: PackageCardLine;
  /** Числа и сроки, которых в новой карточке нет; пусто — пропала сама строка. */
  readonly missing: readonly string[];
}

/** Правки с фактами в тексте; навыки и программы модель вправе назвать иначе. */
const PROSE: ReadonlySet<string> = new Set(['about', 'result', 'project', 'wish']);
/** У места одна такая правка: другая того же вида заменяет её. */
const SINGLE: ReadonlySet<string> = new Set(['place', 'teamSize']);
/** Один текст на раздел: рядом с ним второй такой же не встанет. */
const WHOLE: ReadonlySet<string> = new Set(['about', 'project']);

/** Правка карточки без решений о ней: их вернёт сверка с прежними пакетами. */
export const plainLine = (line: PackageLine): PackageLine => {
  const { kept, original: _original, continues: _continues, ...rest } = line;
  return { ...rest, text: kept?.text ?? line.text };
};

/** Включённые правки ждущих решения пакетов, какими их видит кандидат. */
export function packageCard(packages: readonly (readonly PackageLine[])[]): PackageCardLine[] {
  const lines = packages.flatMap((pack, index) => {
    const own = (id: string) => `${index}:${id}`;
    const off = new Set(pack.filter(({ kept }) => kept?.off).map(({ id }) => id));
    // Выключенное место уводит за собой и свои строки.
    return pack
      .filter(
        ({ kind, id, dependsOn = '' }) => kind !== 'remove' && !off.has(id) && !off.has(dependsOn),
      )
      .map((line) => ({
        ...line,
        id: own(line.id),
        ...(line.dependsOn
          ? { dependsOn: own(line.dependsOn), experienceId: own(line.dependsOn) }
          : {}),
      }));
  });
  const about = lines.filter(({ kind }) => kind === 'about').at(-1);
  return lines
    .filter((line) => line.kind !== 'about' || line === about)
    .map((line, index) => ({
      key: `d${index + 1}`,
      line,
      edited: line.kept?.text !== undefined || line.original !== undefined,
    }));
}

/** Карточка для модели: те же ключи мест, записей и предложений, что и в остальном входе. */
export function cardForModel(request: PackageRequest) {
  const { places, projects, about, sentences, facts, card = [] } = request;
  const keysOf = (line: PackageLine) => [
    ...sentences.filter(({ text }) => line.source?.includes(sourceMark(text))),
    ...facts.filter(({ memoryId }) => line.sourceFactIds.includes(memoryId)),
  ];
  return card.map(({ key, line, edited }) => {
    const { kind, group, fields, aboutMode, previous } = line;
    const place = places.find(({ experienceId }) => experienceId === line.experienceId)?.key;
    const project = projects.find(({ projectId }) => projectId === line.projectId)?.key;
    const replaces = places
      .flatMap((item) => item.lines)
      .filter(({ memoryId }) => line.replacesMemoryIds?.includes(memoryId));
    const paragraph = about.find(({ text }) => text === previous)?.key;
    return {
      key,
      kind,
      ...((place ?? project ?? group) ? { where: place ?? project ?? group } : {}),
      text: plainLine(line).text,
      ...(fields ? { fields } : {}),
      ...(aboutMode ? { mode: aboutMode } : {}),
      ...(aboutMode === 'paragraph' && paragraph ? { paragraph } : {}),
      ...(replaces.length > 0 ? { replaces: replaces.map((item) => item.key) } : {}),
      ...(edited ? { edited } : {}),
      from: keysOf(line).map((item) => item.key),
    };
  });
}

/** Поправленное в прежней карточке кандидат написал сам: это такие же его слова, как рассказ. */
export const editedTexts = ({ card = [] }: PackageRequest): string[] =>
  card.filter(({ edited }) => edited).map(({ line }) => plainLine(line).text);

/** Повторяет ли результат уже взятый; в дополнении новое число о том же деле — обновление, а не повтор. */
export function writtenBefore(
  request: PackageRequest,
  lines: readonly PackageLine[],
  text: string,
  placeId: string,
): boolean {
  const facts = measuresOf(text);
  return lines.some((line) => {
    if (line.kind !== 'result') return false;
    const share = line.experienceId === placeId ? RETOLD_SHARE : undefined;
    if (!saysTheSame(line.text, text, share)) return false;
    const before = measuresOf(line.text);
    return !request.card || facts.every((measure) => named(measure, before));
  });
}

/** Правки, которые кандидат сам исправил или отменил: на это указывают слова из дополнения. */
function outdated(request: PackageRequest, output: PackageOutput): ReadonlySet<string> {
  const added = new Set(request.added);
  return new Set(
    output.outdated.filter(({ from }) => from.some((key) => added.has(key))).map(({ key }) => key),
  );
}

/** Строки, которые продолжают прежние слово в слово или пересказом. */
const continuedBy = (
  lines: readonly PackageLine[],
  card: readonly PackageCardLine[],
): ReadonlyMap<string, PackageLine> => {
  const matches = matchLines(
    lines,
    card.map(({ line }) => line),
  );
  return new Map(
    lines.flatMap((next) => {
      const old = matches.get(next.id);
      return old ? [[old.id, next] as const] : [];
    }),
  );
};

/** То же и строки, вставшие на место прежних: тот же раздел, проект или запись профиля. */
const successorsOf = (
  lines: readonly PackageLine[],
  card: readonly PackageCardLine[],
): ReadonlyMap<string, PackageLine> => {
  const found = continuedBy(lines, card);
  const matched = new Set([...found.values()]);
  const instead = card.flatMap(({ line }) => {
    const same = lines.find(
      (next) =>
        !matched.has(next) &&
        next.kind === line.kind &&
        (next.kind === 'about' ||
          ((SINGLE.has(next.kind) || next.kind === 'project') && next.group === line.group) ||
          (next.projectId !== undefined && next.projectId === line.projectId) ||
          next.replacesMemoryIds?.some((id) => line.replacesMemoryIds?.includes(id))),
    );
    return same ? [[line.id, same] as const] : [];
  });
  return new Map([...instead, ...found]);
};

/** Карточка в порядке до сверки потерь: обновлённое стоит один раз, ручной текст — дословно. */
export function settledCard<Content extends Pick<CheckedContent, 'lines'>>(
  request: PackageRequest,
  output: PackageOutput,
  content: Content,
): Content {
  // Строку, которую модель сама назвала отменённой и всё же вернула слово в слово, карточка не берёт.
  const marked = outdated(request, output);
  const gone = new Set(
    request.card
      ?.filter(({ key, line }) => marked.has(key) && line.kind === 'result')
      .map(({ line }) => plainLine(line).text),
  );
  const left = content.lines.filter(({ kind, text }) => kind !== 'result' || !gone.has(text));
  const lines = withoutOutdated(request, withOwnTexts(request, left));
  return { ...content, lines: [...lines] };
}

/** «О себе» и описание проекта человек написал сам: новое из дополнения встаёт после его слов. */
function withOwnTexts(
  request: PackageRequest,
  lines: readonly PackageLine[],
): readonly PackageLine[] {
  const { card = [] } = request;
  const successors = successorsOf(lines, card);
  return card
    .filter(({ line, edited }) => edited && WHOLE.has(line.kind))
    .reduce((current, { line }) => {
      const next = successors.get(line.id);
      const own = plainLine(line);
      if (!next || next.text.startsWith(own.text)) return current;
      const text = withNews(request, own.text, next.text);
      const { id, source, sourceFactIds, dependsOn, experienceId } = next;
      const link = { id, source, sourceFactIds, dependsOn, experienceId };
      return current.map((item) => (item.id === id ? { ...own, ...link, text } : item));
    }, lines);
}

/** Прежний результат рядом с его обновлением лишний: остаётся новая строка. */
function withoutOutdated(
  request: PackageRequest,
  lines: readonly PackageLine[],
): readonly PackageLine[] {
  const { card = [] } = request;
  const continued = continuedBy(lines, card);
  return card
    .filter(({ line }) => line.kind === 'result')
    .reduce((current, { line }) => {
      const old = current.find(({ id }) => id === continued.get(line.id)?.id);
      if (!old) return current;
      const others = current.filter((next) => next !== old);
      const instead = replacedBy(request, plainLine(line).text, others);
      if (!instead) return current;
      // Запись профиля, которую меняла прежняя строка, теперь меняет новая.
      const { previous, replacesMemoryIds } = old;
      const moved = replacesMemoryIds && !instead.replacesMemoryIds;
      return others.map((next) =>
        next === instead && moved ? { ...next, previous, replacesMemoryIds } : next,
      );
    }, lines);
}

/** Строка, которая обновила прежнюю: ни одного своего числа у прежней не осталось. */
function replacedBy(
  request: PackageRequest,
  text: string,
  lines: readonly PackageLine[],
): PackageLine | undefined {
  const facts = measuresOf(text).map((measure) => ({
    measure,
    by: updated(request, text, measure, lines),
  }));
  const [instead] = facts.flatMap(({ by }) => by ?? []);
  if (!instead) return undefined;
  const now = measuresOf(instead.text);
  return facts.every(({ measure, by }) => by || named(measure, now)) ? instead : undefined;
}

export function lostFromCard(
  request: PackageRequest,
  output: PackageOutput,
  { lines }: Pick<CheckedContent, 'lines'>,
): CardLoss[] {
  const { card = [] } = request;
  const successors = successorsOf(lines, card);
  const continued = continuedBy(lines, card);
  const marked = outdated(request, output);
  const gone = new Set(
    card
      .filter(
        ({ key, line }) =>
          marked.has(key) ||
          (line.kind === 'result' && !successors.has(line.id) && withdrawn(request, line, lines)),
      )
      .map(({ key }) => key),
  );
  // Отменённый факт уходит и из «О себе»: там он не потерян.
  const cancelled = card.filter(({ key }) => gone.has(key)).map(({ line }) => plainLine(line).text);
  // Своя правка кандидата встаёт на строку, которая её продолжает: её числа на месте.
  const own = card.filter(({ line, edited }) => edited && continued.has(line.id));
  const written = [
    ...lines.flatMap((line) => [line.text, ...Object.values(line.fields ?? {}).map(String)]),
    ...own.map(({ line }) => plainLine(line).text),
    ...cancelled,
  ].flatMap(measuresOf);
  return card.flatMap((item): CardLoss[] => {
    const { line, key, edited } = item;
    const { text } = plainLine(line);
    if (gone.has(key)) return [];
    if (edited) {
      const stays = continued.has(line.id) || replacedBy(request, text, lines) !== undefined;
      return stays ? [] : [{ card: item, missing: [] }];
    }
    if (SINGLE.has(line.kind)) return successors.has(line.id) ? [] : [{ card: item, missing: [] }];
    if (!PROSE.has(line.kind)) return [];
    const missing = lostIn(request, text, lines, written);
    return missing.length > 0 ? [{ card: item, missing }] : [];
  });
}

/** Числа и сроки, которых в карточке больше нет и которые дополнение не обновило. */
function lostIn(
  request: PackageRequest,
  text: string,
  lines: readonly PackageLine[],
  written: readonly Measure[],
): string[] {
  const lost = sentencesOf(text).flatMap((said) =>
    measuresOf(said)
      .filter((one) => !named(one, written) && !updated(request, said, one, lines))
      .map((one) => one.said),
  );
  return [...new Set(lost)];
}

/** Место прежней строки в новой карточке; нового места там нет — возвращается и оно. */
function placeFor(
  line: PackageLine,
  lines: readonly PackageLine[],
  card: readonly PackageCardLine[],
): { readonly lines: readonly PackageLine[]; readonly place?: PackageLine } {
  if (!line.dependsOn) return { lines };
  const old = card.find((item) => item.line.id === line.dependsOn)?.line;
  const places = lines.filter(({ kind }) => kind === 'place');
  const matches = old ? matchLines(places, [old]) : new Map<string, PackageLine>();
  const place =
    places.find(({ group }) => group === line.group) ?? places.find(({ id }) => matches.has(id));
  if (place || !old) return { lines, ...(place ? { place } : {}) };
  const restored = { ...plainLine(old), id: freeId(lines) };
  return { lines: [restored, ...lines], place: restored };
}

function freeId(lines: readonly PackageLine[]): string {
  const taken = new Set(lines.map(({ id }) => id));
  return Array.from({ length: lines.length + 1 }, (_, index) => `k${index + 1}`).find(
    (id) => !taken.has(id),
  )!;
}

/** Записи места, которые заменяет ещё только эта строка, и их нынешний текст. */
function replacing(line: PackageLine, others: readonly PackageLine[], request: PackageRequest) {
  if (!line.replacesMemoryIds) return line;
  const taken = new Set(others.flatMap((other) => other.replacesMemoryIds ?? []));
  const { replacesMemoryIds, previous: _previous, ...rest } = line;
  const left = request.places
    .flatMap((place) => place.lines)
    .filter(({ memoryId }) => replacesMemoryIds.includes(memoryId) && !taken.has(memoryId));
  if (left.length === 0) return rest;
  return {
    ...rest,
    previous: left.map(({ text }) => text).join('\n'),
    replacesMemoryIds: left.map(({ memoryId }) => memoryId),
  };
}

/** Говорит ли строка о том, чего нет ни в прежней, ни в соседних: это другое дело, оно остаётся рядом. */
function onlyHere(next: PackageLine, old: PackageLine, others: readonly PackageLine[]): boolean {
  const elsewhere = [old, ...others].flatMap(({ text }) => measuresOf(text));
  return measuresOf(next.text).some((measure) => !named(measure, elsewhere));
}

/** Абзац и описание проекта одни на раздел: сказанное в дополнении встаёт после прежнего текста. */
function withNews(request: PackageRequest, old: string, next: string): string {
  const text = [old, ...newsIn(request, next, old)].join(' ');
  return text.length <= PROFILE_PACKAGE_TEXT_MAX ? text : old;
}

/** Прежний текст без предложений, которые дополнение обновило: новое скажет строка из ответа. */
function stillTrue(request: PackageRequest, text: string, lines: readonly PackageLine[]): string {
  return sentencesOf(text)
    .filter((said) => replacedBy(request, said, lines))
    .reduce((left, said) => left.replace(said, ''), text)
    .replace(/ {2,}/gu, ' ')
    .trim();
}

/** Потерянное возвращается прежней строкой целиком, вместо её неполного пересказа. */
export function restoreCard<Content extends Pick<CheckedContent, 'lines'>>(
  request: PackageRequest,
  content: Content,
  losses: readonly CardLoss[],
): Content {
  const { card = [] } = request;
  // Кто чью строку продолжает, видно до возврата: вернувшаяся строка соседнюю не вытесняет.
  const successors = successorsOf(content.lines, card);
  const usedBy = (id: string) => [...successors.values()].filter((next) => next.id === id).length;
  const lines = losses.reduce<readonly PackageLine[]>((current, { card: { line, edited } }) => {
    if (current.some((next) => next.kind === 'place' && samePlace(next, line))) return current;
    const target = placeFor(line, current, card);
    const successor = target.lines.find(({ id }) => id === successors.get(line.id)?.id);
    const others = target.lines.filter((next) => next !== successor);
    const { place } = target;
    const restored = {
      ...replacing(plainLine(line), others, request),
      id: freeId(target.lines),
      ...(place ? { dependsOn: place.id, experienceId: place.id, group: place.group } : {}),
    };
    if (!successor) return [...target.lines, restored];
    const both =
      successor.kind === 'result' &&
      (usedBy(successor.id) > 1 || onlyHere(successor, line, others));
    const base = edited ? restored.text : stillTrue(request, restored.text, target.lines);
    const text = WHOLE.has(line.kind) ? withNews(request, base, successor.text) : restored.text;
    const whole = { ...restored, text };
    return target.lines.flatMap((next) => {
      if (next !== successor) return [next];
      // Записи профиля заменяет прежняя строка: у второй их больше нет.
      const beside = { ...next, previous: undefined, replacesMemoryIds: undefined };
      return both ? [restored, beside] : [whole];
    });
  }, content.lines);
  const given = new Set(content.lines.map(({ id }) => id));
  return { ...content, lines: withinLimit(lines, given) };
}

/** Пакет не длиннее предела: вернувшимся фактам уступают последние навыки, затем последние строки. */
function withinLimit(lines: readonly PackageLine[], given: ReadonlySet<string>): PackageLine[] {
  const extra = lines.length - PROFILE_PACKAGE_MAX_LINES;
  if (extra <= 0) return [...lines];
  const fresh = lines.filter(({ id, kind }) => given.has(id) && kind !== 'place');
  const skills = fresh.filter(({ kind }) => kind === 'skill');
  const rest = fresh.filter(({ kind }) => kind !== 'skill');
  const spare = new Set([...rest, ...skills].slice(-extra));
  return lines.filter((line) => !spare.has(line)).slice(0, PROFILE_PACKAGE_MAX_LINES);
}

const samePlace = (next: PackageLine, line: PackageLine): boolean =>
  line.kind === 'place' && next.group === line.group;
