import { PROFILE_PACKAGE_MAX_LINES, PROFILE_PACKAGE_TEXT_MAX } from '../../shared/profilePackage';
import type { CheckedContent, PackageLine } from './profilePackage';
import { matchLines, sourceMark } from './profilePackageContinuity';
import type { PackageOutput } from './profilePackagePrompt';
import type { PackageCardLine, PackageRequest } from './profilePackageRequest';
import { sentencesOf } from './profilePackageSources';
import { lostNumbers } from './profilePackageText';
import { quantityFacts } from './quantityFacts';
import { lostSpans } from './shortSpans';
import { RETOLD_SHARE, saysTheSame } from './textStems';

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

/** Правки, которые кандидат сам исправил или отменил: на это указывают слова из дополнения. */
function outdated(request: PackageRequest, output: PackageOutput): ReadonlySet<string> {
  const added = new Set(request.added);
  return new Set(
    output.outdated.filter(({ from }) => from.some((key) => added.has(key))).map(({ key }) => key),
  );
}

/** «Не 40, а 25», «я ошибся»: предложение правит сказанное раньше. */
const CORRECTION =
  /ошиб(?:ся|лась)|неверно|неправильно|исправ(?:ь|ляю)|поправ(?:ь|ка|лю)|точнее|вернее|на самом деле|не\s+(?:из\s+)?\d|вместо|(?<!\p{L})(?:убери|удали|mistake|wrong|actually|correction|instead|rather|not\s+\d|remove)(?!\p{L})/iu;

const correctionsIn = ({ sentences, added = [] }: PackageRequest): string[] =>
  sentences
    .filter(({ key, text }) => added.includes(key) && CORRECTION.test(text))
    .map(({ text }) => text);

/** Числа, которые кандидат сам исправил; «не 64, а 46 тысяч» — это и о 64 тысячах. */
export function correctedNumbers(request: PackageRequest): (value: number) => boolean {
  const said = new Set(quantityFacts(correctionsIn(request).join('\n')).map(({ value }) => value));
  return (value) => [1, 1e3, 1e6].some((scale) => said.has(value / scale));
}

/** Новая строка стоит на исправлении и говорит о том же деле, что прежняя. */
function correctedIn(
  line: PackageLine,
  successor: PackageLine | undefined,
  lines: readonly PackageLine[],
  corrections: readonly string[],
): boolean {
  const marks = corrections.map(sourceMark);
  return lines.some(
    (next) =>
      next.kind === line.kind &&
      next.source?.some((mark) => marks.includes(mark)) &&
      (next === successor || saysTheSame(next.text, plainLine(line).text, RETOLD_SHARE)),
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

export function lostFromCard(
  request: PackageRequest,
  output: PackageOutput,
  { lines }: Pick<CheckedContent, 'lines'>,
): CardLoss[] {
  const { card = [] } = request;
  const successors = successorsOf(lines, card);
  const continued = continuedBy(lines, card);
  const corrections = correctionsIn(request);
  const corrected = correctedNumbers(request);
  const gone = outdated(request, output);
  // Своя правка кандидата встаёт на строку, которая её продолжает: её числа на месте.
  const own = card.filter(({ line, edited }) => edited && continued.has(line.id));
  const written = [
    ...lines.map((line) => `${line.text} ${JSON.stringify(line.fields ?? {})}`),
    ...own.map(({ line }) => plainLine(line).text),
    // Срок, который кандидат сам исправил, не потерян.
    ...corrections,
  ].join('\n');
  const numbers = quantityFacts(written);
  return card.flatMap((item): CardLoss[] => {
    const { line, key, edited } = item;
    const successor = successors.get(line.id);
    if (gone.has(key) || correctedIn(line, successor, lines, corrections)) return [];
    if (edited) return continued.has(line.id) ? [] : [{ card: item, missing: [] }];
    if (SINGLE.has(line.kind)) return successor ? [] : [{ card: item, missing: [] }];
    if (!PROSE.has(line.kind)) return [];
    const missing = [
      ...lostNumbers(line.text, numbers)
        .filter((value) => !corrected(value))
        .map(String),
      ...lostSpans(line.text, written),
    ];
    return missing.length > 0 ? [{ card: item, missing }] : [];
  });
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

/** Есть ли в строке число из дополнения, которого больше нигде нет: такую строку не убирают. */
function onlyHere(next: PackageLine, old: PackageLine, others: readonly PackageLine[]): boolean {
  const elsewhere = quantityFacts([old, ...others].map(({ text }) => text).join('\n'));
  return lostNumbers(next.text, elsewhere).length > 0;
}

/** Абзац и описание проекта одни на раздел: сказанное в дополнении встаёт после прежнего текста. */
function withNews(
  old: PackageLine,
  next: PackageLine,
  others: readonly PackageLine[],
  edited: boolean,
): string {
  if (edited || (old.kind !== 'about' && old.kind !== 'project')) return old.text;
  const known = quantityFacts([old, ...others].map(({ text }) => text).join('\n'));
  const news = sentencesOf(next.text).filter((said) => lostNumbers(said, known).length > 0);
  const text = [old.text, ...news].join(' ');
  return text.length <= PROFILE_PACKAGE_TEXT_MAX ? text : old.text;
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
    const whole = { ...restored, text: withNews(restored, successor, others, edited) };
    return target.lines.flatMap((next) => {
      if (next !== successor) return [next];
      // Записи профиля заменяет прежняя строка: у второй их больше нет.
      const beside = { ...next, previous: undefined, replacesMemoryIds: undefined };
      return both ? [restored, beside] : [whole];
    });
  }, content.lines);
  return { ...content, lines: withinLimit(lines) };
}

/** Пакет не длиннее предела: последними добавленные навыки уступают место вернувшимся фактам. */
function withinLimit(lines: readonly PackageLine[]): PackageLine[] {
  const extra = lines.length - PROFILE_PACKAGE_MAX_LINES;
  if (extra <= 0) return [...lines];
  const spare = new Set(lines.filter(({ kind }) => kind === 'skill').slice(-extra));
  return lines.filter((line) => !spare.has(line)).slice(0, PROFILE_PACKAGE_MAX_LINES);
}

const samePlace = (next: PackageLine, line: PackageLine): boolean =>
  line.kind === 'place' && next.group === line.group;
