import { PROFILE_PACKAGE_MAX_LINES, PROFILE_PACKAGE_TEXT_MAX } from '../../shared/profilePackage';
import type { CheckedContent, PackageLine } from './profilePackage';
import { matchLines, sourceMark } from './profilePackageContinuity';
import { measuresOf, named } from './profilePackageMeasures';
import type { PackageOutput } from './profilePackagePrompt';
import type { PackageCardLine, PackageRequest } from './profilePackageRequest';
import {
  addedSentences,
  citesAdded,
  contains,
  covers,
  leftOf,
  sameName,
  newSentences,
  replacedFor,
  replacedIn,
  withoutReplaced,
  type Replaced,
} from './profilePackageReplaced';
import { RETOLD_SHARE, saysTheSame, stems } from './textStems';

/**
 * Дополненный рассказ собирается на основе прежней карточки. Модель может пересказать правку без
 * её числа или срока: здесь такая потеря находится, а прежняя строка возвращается целиком.
 */
export interface CardLoss {
  readonly card: PackageCardLine;
  /** Числа, сроки и слова, которых в новой карточке нет; пусто — пропала сама строка. */
  readonly missing: readonly string[];
}

/** Правки с фактами в тексте. Навыки и программы сверяются по названиям в `withNames`. */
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

/** Повторяет ли результат уже взятый; при дополнении повтор — только строка без нового слова и числа. */
export function writtenBefore(
  request: PackageRequest,
  lines: readonly PackageLine[],
  text: string,
  placeId: string,
): boolean {
  const [facts, words] = [measuresOf(text), stems(text)];
  const same = (line: PackageLine) =>
    contains(cardText(line), text) && contains(text, cardText(line));
  // Правка из карточки стоит сама: длинную соседку, где она внутри, человек мог выключить.
  const standing = (request.card ?? []).some(({ line }) => line.kind === 'result' && same(line));
  return lines.some((line) => {
    if (line.kind !== 'result') return false;
    if (standing) return line.experienceId === placeId && same(line);
    const share = line.experienceId === placeId ? RETOLD_SHARE : undefined;
    if (!saysTheSame(line.text, text, share)) return false;
    if (!request.card) return true;
    const [before, known] = [measuresOf(line.text), stems(line.text)];
    return (
      words.every((stem) => known.includes(stem)) &&
      facts.every((measure) => named(measure, before))
    );
  });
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

/** Две роли у одного работодателя — разные места. */
const sameRole = (next: PackageLine, line: PackageLine): boolean =>
  next.group === line.group &&
  (next.dependsOn !== undefined ||
    line.dependsOn !== undefined ||
    next.experienceId === line.experienceId);

/** Правка, которая в своём разделе одна: «О себе», проект, место, размер команды. */
const sameSlot = (next: PackageLine, line: PackageLine): boolean =>
  next.kind === line.kind &&
  (next.kind === 'about' ||
    (SINGLE.has(next.kind) && sameRole(next, line)) ||
    (next.kind === 'project' &&
      (next.group === line.group ||
        (next.projectId !== undefined && next.projectId === line.projectId))));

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
        (sameSlot(next, line) ||
          (next.kind === line.kind &&
            next.replacesMemoryIds?.some((id) => line.replacesMemoryIds?.includes(id)))),
    );
    return same ? [[line.id, same] as const] : [];
  });
  return new Map([...instead, ...found]);
};

const cardText = (line: PackageLine): string => plainLine(line).text;

/** Стоит ли прежняя правка в новой карточке теми же словами. */
const verbatim = (lines: readonly PackageLine[], line: PackageLine, text: string) =>
  lines.find(
    (next) => next.kind === line.kind && sameRole(next, line) && contains(next.text, text),
  );

/** Карточка в порядке до сверки потерь: заменённое ушло, ручной текст стоит дословно. */
export function settledCard<Content extends Pick<CheckedContent, 'lines'>>(
  request: PackageRequest,
  output: PackageOutput,
  content: Content,
): Content {
  const replaced = replacedIn(request, output, content.lines, cardText);
  const whole = withPlaces(request, replaced, content.lines);
  const lines = withoutGone(request, replaced, withOwnTexts(request, replaced, whole));
  // Правку вместо поправленной рукой прежний ручной текст больше не заменяет.
  const edited = new Set((request.card ?? []).filter((item) => item.edited).map(({ key }) => key));
  const own = new Set(
    replaced.filter(({ key }) => edited.has(key)).flatMap(({ by }) => by.map(({ id }) => id)),
  );
  return {
    ...content,
    lines: withoutEchoes(request, lines).map((line) =>
      own.has(line.id) && !line.kept ? { ...line, kept: { text: line.text } } : line,
    ),
  };
}

/** Поля места, которые новый ответ назвал; остальные стоят прежние. */
const filled = (now: PackageLine['fields'], before: PackageLine['fields']) => {
  const said = Object.fromEntries(
    Object.entries(now ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  );
  const { current, endDate, ...rest } = before ?? {};
  // «Закрыл в 2023» снимает «по сейчас», и наоборот.
  return {
    ...rest,
    ...(current && !said.endDate ? { current } : {}),
    ...(endDate && !said.current ? { endDate } : {}),
    ...said,
  };
};

/** Должность и даты нового места меняет только реплика: пересказ их не стирает и не переписывает. */
function withPlaces(
  request: PackageRequest,
  replaced: readonly Replaced[],
  lines: readonly PackageLine[],
): readonly PackageLine[] {
  const { card = [] } = request;
  const places = card.filter(({ line }) => line.kind === 'place');
  const successors = successorsOf(lines, places);
  return places.reduce((current, { key, line }) => {
    const next = successors.get(line.id);
    if (!next) return current;
    const said = citesAdded(request, next) || replaced.some((item) => item.key === key);
    const fields = said ? filled(next.fields, line.fields) : line.fields;
    const text = said ? next.text : cardText(line);
    return current.map((item) => (item.id === next.id ? { ...item, text, fields } : item));
  }, lines);
}

/** «О себе» и описание проекта человек написал сам: новое из дополнения встаёт после его слов. */
function withOwnTexts(
  request: PackageRequest,
  replaced: readonly Replaced[],
  lines: readonly PackageLine[],
): readonly PackageLine[] {
  const { card = [] } = request;
  const successors = successorsOf(lines, card);
  return card
    .filter(({ line, edited }) => edited && WHOLE.has(line.kind))
    .reduce((current, item) => {
      const next = successors.get(item.line.id);
      const own = plainLine(item.line);
      if (!next) return current;
      const whole = contains(next.text, own.text);
      const text = whole ? next.text : withNews(request, replaced, item, next);
      const { id, source, sourceFactIds, dependsOn, experienceId } = next;
      const link = { id, source, sourceFactIds, dependsOn, experienceId };
      return current.map((line) =>
        line.id === id ? { ...own, ...link, text, kept: { text } } : line,
      );
    }, lines);
}

/** Модель назвала строку заменённой и всё же вернула её: остаётся новая. */
function withoutGone(
  request: PackageRequest,
  replaced: readonly Replaced[],
  lines: readonly PackageLine[],
): readonly PackageLine[] {
  const { card = [] } = request;
  return card
    .filter(({ line }) => !WHOLE.has(line.kind) && PROSE.has(line.kind))
    .reduce((current, { key, line }) => {
      const text = cardText(line);
      const own = replaced.filter((item) => item.key === key);
      const old = verbatim(current, line, text);
      if (!old || !covers(own, text)) return current;
      const by = own.flatMap((item) => item.by).filter(({ id }) => id !== old.id);
      if (by.length === 0 && own.some((item) => item.by.length > 0)) return current;
      // Запись профиля, которую меняла прежняя строка, теперь меняет новая.
      const { previous, replacesMemoryIds } = old;
      const heir = by.find((next) => next.kind === line.kind && !next.replacesMemoryIds);
      return current
        .filter((next) => next !== old)
        .map((next) =>
          replacesMemoryIds && next.id === heir?.id
            ? { ...next, previous, replacesMemoryIds }
            : next,
        );
    }, lines);
}

/**
 * Прежние правки, которых в новой карточке нет целиком или без числа. Замену и отмену называет
 * модель: пока связь не названа, прежняя правка нужна.
 */
export function lostFromCard(
  request: PackageRequest,
  output: PackageOutput,
  { lines }: Pick<CheckedContent, 'lines'>,
): CardLoss[] {
  const { card = [] } = request;
  const found = { successors: successorsOf(lines, card), continued: continuedBy(lines, card) };
  const replaced = replacedIn(request, output, lines, cardText);
  const kept = new Set(card.map(({ line }) => cardText(line)));
  return card.flatMap((item): CardLoss[] => {
    const { line, edited } = item;
    const text = cardText(line);
    if (!PROSE.has(line.kind) && !SINGLE.has(line.kind) && !edited) return [];
    if (verbatim(lines, line, text)) return [];
    const own = replacedFor(request, replaced, item);
    const direct = own.filter(({ key }) => key === item.key);
    if (covers(direct, text) || (SINGLE.has(line.kind) && direct.length > 0)) return [];
    const gone: CardLoss = { card: item, missing: [] };
    const successor = found.successors.get(line.id);
    if (edited) {
      if (WHOLE.has(line.kind)) return successor ? [] : [gone];
      const next = found.continued.get(line.id);
      return next && !citesAdded(request, next) ? [] : [gone];
    }
    if (SINGLE.has(line.kind)) {
      // Число людей меняет только реплика: пересказ прежнего рассказа его не правит.
      const stands = successor && (line.kind === 'place' || citesAdded(request, successor));
      return stands ? [] : [gone];
    }
    const near = lines.filter(
      (next) =>
        next === successor ||
        (next.source?.some((mark) => line.source?.includes(mark)) &&
          (WHOLE.has(line.kind) || (next.kind !== 'about' && !kept.has(next.text)))),
    );
    const now = [...near.map((next) => next.text), ...own.map(({ was }) => was)];
    if (near.length === 0) return [gone];
    // Пересказ и слияние строк годятся, пока в них стоит всё прежнее.
    const missing = leftOf(text, now);
    return missing.length > 0 ? [{ card: item, missing }] : [];
  });
}

/** Новое из первого ответа встаёт в ту же правку второго, если второй этой реплики не взял. */
function withSlotNews(
  slot: PackageLine,
  line: PackageLine,
  added: ReadonlySet<string>,
  past: readonly string[],
): PackageLine {
  const marks = (line.source ?? []).filter((mark) => added.has(mark));
  const source = [...new Set([...(slot.source ?? []), ...(line.source ?? [])])];
  if (line.kind === 'tools') {
    const names = [slot.text, line.text].flatMap((text) => text.split(/,\s*/u));
    return { ...slot, text: [...new Set(names)].join(', '), source };
  }
  // Прежний текст с ключом новой реплики её не рассказал.
  const taken =
    marks.every((mark) => slot.source?.includes(mark)) &&
    (slot.kind === 'place' || !past.includes(slot.text));
  if (line.kind === 'place') {
    const fields = taken ? filled(slot.fields, line.fields) : filled(line.fields, slot.fields);
    return { ...slot, fields, source };
  }
  if (taken) return slot;
  if (!WHOLE.has(line.kind)) return { ...slot, text: line.text, fields: line.fields, source };
  const text = [slot.text, ...newSentences(line.text, [slot.text])].join(' ');
  if (text.length > PROFILE_PACKAGE_TEXT_MAX) return slot;
  return { ...slot, text, source, ...(slot.kept ? { kept: { ...slot.kept, text } } : {}) };
}

/** Повторный ответ вернул прежнее, но забыл новое из первого: оно остаётся. */
export function withFirstNews<Content extends Pick<CheckedContent, 'lines'>>(
  request: PackageRequest,
  first: readonly PackageLine[],
  content: Content,
): Content {
  const past = (request.card ?? []).map(({ line }) => cardText(line));
  const news = first.filter(
    (line) =>
      line.kind !== 'skill' &&
      citesAdded(request, line) &&
      // У места новое бывает только в датах: заголовок при этом прежний.
      (line.kind === 'place' || !past.includes(line.text)),
  );
  const added = new Set(addedSentences(request).map(sourceMark));
  const lines = news.reduce<readonly PackageLine[]>((current, line) => {
    const slot = current.find(
      (next) =>
        sameSlot(next, line) ||
        (line.kind === 'tools' && next.kind === 'tools' && sameRole(next, line)),
    );
    if (slot) {
      const whole = withSlotNews(slot, line, added, past);
      return current.map((next) => (next === slot ? whole : next));
    }
    if (verbatim(current, line, line.text)) return current;
    const said = current.filter((next) => citesAdded(request, next)).map(({ text }) => text);
    if (leftOf(line.text, said).length === 0) return current;
    const place = current.find(({ kind, group }) => kind === 'place' && group === line.group);
    if (line.dependsOn && !place) return current;
    const link = place ? { dependsOn: place.id, experienceId: place.id } : {};
    return [...current, { ...line, ...link, id: freeId(current) }];
  }, content.lines);
  return { ...content, lines: withoutEchoes(request, lines) };
}

/**
 * О чём модель стоит переспросить: реплика дополнения не дала ничего, или заменённое число ещё стоит в
 * другой правке. Само по себе это ничего не меняет, ответить может только модель.
 */
export function openInCard(
  request: PackageRequest,
  output: PackageOutput,
  { lines }: Pick<CheckedContent, 'lines'>,
): string[] {
  const { card = [], added = [] } = request;
  const replaced = replacedIn(request, output, lines, cardText);
  const past = card.map(({ line }) => cardText(line)).join('\n');
  const settled = new Set([...output.weak, ...output.foreign]);
  const unused = request.sentences
    .filter(({ key, text }) => {
      if (!added.includes(key) || settled.has(key) || text.trimEnd().endsWith('?')) return false;
      if (output.outdated.some(({ quote }) => contains(text, quote))) return false;
      const taken = lines.filter(
        (line) => line.source?.includes(sourceMark(text)) && !contains(past, line.text),
      );
      // «Обучение персонала» не говорит, что пекарей было пять.
      const told = taken.flatMap((line) => measuresOf(line.text));
      return taken.length === 0 || measuresOf(text).some((one) => !named(one, told));
    })
    .map(
      ({ key, text }) =>
        `- ${key} «${text}» не вошло в правки или вошло без числа: добавь новую правку или допиши about; о работе здесь ничего нет — ключ в weak`,
    );
  const stale = replaced.flatMap(({ key, was, by }) => {
    const now = by.flatMap(({ text }) => measuresOf(text));
    const old = measuresOf(was).filter((one) => !named(one, now));
    return card
      .filter((item) => item.key !== key && PROSE.has(item.line.kind))
      .filter(({ line }) => verbatim(lines, line, cardText(line)))
      .filter(({ line }) => old.some((one) => named(one, measuresOf(cardText(line)))))
      .map(
        (item) =>
          `- ${item.key} «${cardText(item.line)}»: здесь ещё стоит «${was}»; если это тот же факт, исправь и эту правку и запиши её в outdated, если другой — не трогай`,
      );
  });
  return [...new Set([...unused, ...stale])];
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

/** Говорит ли строка о новом: она стоит на дополнении или называет число, которого рядом нет. */
function saysMore(
  request: PackageRequest,
  next: PackageLine,
  others: readonly PackageLine[],
): boolean {
  const elsewhere = others.flatMap(({ text }) => measuresOf(text));
  return citesAdded(request, next) || measuresOf(next.text).some((one) => !named(one, elsewhere));
}

/** Абзац и описание проекта одни на раздел: сказанное в дополнении встаёт после прежнего текста. */
function withNews(
  request: PackageRequest,
  replaced: readonly Replaced[],
  item: PackageCardLine,
  next: PackageLine,
  others: readonly PackageLine[] = [],
): string {
  const { line } = item;
  const old = cardText(line);
  const own = withoutReplaced(replacedFor(request, replaced, item), old);
  const earlier = [old, line.text, line.original ?? '', ...others.map(({ text }) => text)];
  const news = citesAdded(request, next) ? newSentences(next.text, earlier) : [];
  const text = [own, ...news].filter(Boolean).join(' ');
  return text !== '' && text.length <= PROFILE_PACKAGE_TEXT_MAX ? text : old;
}

/** Потерянное возвращается прежней строкой целиком, вместо её неполного пересказа. */
export function restoreCard<Content extends Pick<CheckedContent, 'lines'>>(
  request: PackageRequest,
  output: PackageOutput,
  content: Content,
  losses: readonly CardLoss[],
): Content {
  const { card = [] } = request;
  const replaced = replacedIn(request, output, content.lines, cardText);
  // Кто чью строку продолжает, видно до возврата: вернувшаяся строка соседнюю не вытесняет.
  const successors = successorsOf(content.lines, card);
  const usedBy = (id: string) => [...successors.values()].filter((next) => next.id === id).length;
  const lines = losses.reduce<readonly PackageLine[]>((current, { card: item }) => {
    const { line } = item;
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
      !WHOLE.has(line.kind) &&
      PROSE.has(line.kind) &&
      (usedBy(successor.id) > 1 || saysMore(request, successor, [line, ...others]));
    const text = WHOLE.has(line.kind)
      ? withNews(request, replaced, item, successor, item.edited ? [] : others)
      : restored.text;
    const whole = { ...restored, text };
    return target.lines.flatMap((next) => {
      if (next !== successor) return [next];
      // Записи профиля заменяет прежняя строка: у второй их больше нет.
      const beside = { ...next, previous: undefined, replacesMemoryIds: undefined };
      return both ? [restored, beside] : [whole];
    });
  }, content.lines);
  const given = new Set(content.lines.map(({ id }) => id));
  const whole = withNames(request, replaced, withoutEchoes(request, lines));
  // Программы, к которым вернулись прежние, целиком новыми уже не считаются.
  const spare = whole.filter(
    (line) => given.has(line.id) && (line.kind !== 'tools' || content.lines.includes(line)),
  );
  return { ...content, lines: withinLimit(request, whole, spare) };
}

const namesIn = (text: string): string[] => text.split(/\s*[,;]\s*/u).filter(Boolean);

/** Названия, которые человек отменил или заменил: «1С и Excel» — это два. */
const namesGone = (replaced: readonly Replaced[], key: string): string[] =>
  replaced
    .filter((item) => item.key === key)
    .flatMap(({ was }) => [was, ...was.split(/\s*[,;]\s*|\s+(?:и|and)\s+/u)]);

/** Навыки и программы, которых нет в новой карточке, возвращаются сами: переспрашивать о них незачем. */
function withNames(
  request: PackageRequest,
  replaced: readonly Replaced[],
  lines: readonly PackageLine[],
): PackageLine[] {
  const { card = [] } = request;
  const listed = card.filter(
    ({ line, edited }) => !edited && (line.kind === 'skill' || line.kind === 'tools'),
  );
  const cancelled = (id: string) =>
    replaced.some(
      ({ key, by }) => by.length === 0 && card.some((one) => one.key === key && one.line.id === id),
    );
  return listed.reduce<PackageLine[]>(
    (current, { key, line }) => {
      if (line.dependsOn && cancelled(line.dependsOn)) return current;
      const target = placeFor(line, current, card);
      const place = target.place;
      const own = {
        ...plainLine(line),
        id: freeId(target.lines),
        ...(place ? { dependsOn: place.id, experienceId: place.id, group: place.group } : {}),
      };
      const beside = target.lines.filter((next) => next.kind === line.kind && sameRole(next, own));
      const known = [
        ...beside.flatMap(({ text }) => (line.kind === 'tools' ? namesIn(text) : [text])),
        ...namesGone(replaced, key),
      ];
      const names = line.kind === 'tools' ? namesIn(line.text) : [line.text];
      const missing = names.filter((name) => !known.some((other) => sameName(other, name)));
      if (missing.length === 0) return current;
      const tools = line.kind === 'tools' ? beside[0] : undefined;
      if (!tools) return [...target.lines, { ...own, text: missing.join(', ') }];
      const source = [...new Set([...(tools.source ?? []), ...(line.source ?? [])])];
      const text = [tools.text, ...missing].join(', ');
      return target.lines.map((next) => (next === tools ? { ...tools, text, source } : next));
    },
    [...lines],
  );
}

/** Результат, который слово в слово стоит внутри соседнего с той же фразы, второй раз не нужен. */
function withoutEchoes(request: PackageRequest, lines: readonly PackageLine[]): PackageLine[] {
  const standing = (request.card ?? []).map(({ line }) => cardText(line));
  const within = (line: PackageLine, whole: PackageLine) =>
    whole.kind === 'result' &&
    // Строку не из карточки и не из новой реплики человек мог выключить: она второй не заменит.
    (standing.includes(whole.text) || citesAdded(request, whole)) &&
    whole.text.length > line.text.length &&
    sameRole(whole, line) &&
    contains(whole.text, line.text) &&
    line.source?.some((mark) => whole.source?.includes(mark)) &&
    (line.replacesMemoryIds ?? []).every((id) => whole.replacesMemoryIds?.includes(id));
  return lines.filter(
    (line) =>
      line.kind !== 'result' ||
      line.kept !== undefined ||
      !lines.some((next) => within(line, next)),
  );
}

/** Пакет не длиннее предела: прежним фактам уступает новое, сначала навыки, затем остальные строки. */
function withinLimit(
  request: PackageRequest,
  lines: readonly PackageLine[],
  given: readonly PackageLine[],
): PackageLine[] {
  const extra = lines.length - PROFILE_PACKAGE_MAX_LINES;
  if (extra <= 0) return [...lines];
  const fresh = given.filter(({ kind }) => kind !== 'place');
  const skillsLast = (some: readonly PackageLine[]) => [
    ...some.filter(({ kind }) => kind !== 'skill'),
    ...some.filter(({ kind }) => kind === 'skill'),
  ];
  const isNew = (line: PackageLine) => citesAdded(request, line);
  const old = skillsLast(fresh.filter((line) => !isNew(line)));
  const spare = new Set([...old, ...skillsLast(fresh.filter(isNew))].slice(-extra));
  return lines.filter((line) => !spare.has(line)).slice(0, PROFILE_PACKAGE_MAX_LINES);
}

const samePlace = (next: PackageLine, line: PackageLine): boolean =>
  line.kind === 'place' && next.group === line.group;
