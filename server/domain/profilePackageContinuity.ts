import { createHash } from 'node:crypto';
import { PROFILE_PACKAGE_MAX_LINES, type ProfilePackageStatus } from '../../shared/profilePackage';
import type { PackageLine } from './profilePackage';
import { nextAbout } from './profilePackageApply';
import { quantityFacts } from './quantityFacts';
import { sameSkill } from './skillIdentity';
import { stems } from './textStems';

/**
 * Новый рассказ собирается вместе с прежним, и модель пишет строки заново. Здесь новые строки находят
 * свои прежние: выключенное кандидатом остаётся выключенным, поправленное остаётся поправленным.
 */
export interface EarlierPackage {
  readonly id: string;
  readonly status: ProfilePackageStatus;
  readonly lines: readonly PackageLine[];
  /** Строки, которых в пакете уже нет: исключены при внесении или не повторились в нём. */
  readonly pastLines: readonly PackageLine[];
  /** Внесён или отклонён, пока собирался новый: модель об этом ещё не знала. */
  readonly decidedMeanwhile?: boolean;
}

export interface ContinuedLines {
  readonly lines: PackageLine[];
  /** Прежние строки, которые новый рассказ не повторил: решение о них ещё может понадобиться. */
  readonly pastLines: PackageLine[];
}

/** Та же мысль другими словами: хватает, когда строки стоят на одной фразе рассказа. */
const RETOLD_SHARE = 0.6;
/** Короткая строка внутри длинной — ещё не она: чужой текст не должен встать на её место. */
const COMMON_SHARE = 0.3;
/** На фразе в этом разделе стоит одна строка и там и там: пересказ узнаётся и по немногим словам. */
const ONLY_LINE_SHARE = 0.55;
/** Без общей фразы строки должны почти совпадать. */
const SAME_SHARE = 0.85;
const MAX_CONTINUED = 50;
const MARK_LENGTH = 12;

/** Метка фразы рассказа: сами слова кандидата пакет не хранит. */
export const sourceMark = (sentence: string): string =>
  createHash('sha256')
    .update(sentence.toLocaleLowerCase('ru').replace(/\s+/gu, ' ').trim())
    .digest('hex')
    .slice(0, MARK_LENGTH);

type Link = Pick<PackageLine, 'continues' | 'kept'>;
interface Earlier {
  readonly line: PackageLine;
  readonly link: Link;
  /** Внесена, пока собирался новый пакет: основания всех строк её пакета. */
  readonly appliedWith?: ReadonlySet<string>;
}

const consultantText = (line: PackageLine): string =>
  line.kind === 'remove' ? (line.previous ?? '') : (line.original ?? line.text);

const marksOf = (line: PackageLine): string[] => [...(line.source ?? []), ...line.sourceFactIds];

const common = <T>(left: readonly T[], right: readonly T[]): number =>
  left.filter((item) => right.includes(item)).length;

const listed = (text: string): string[] =>
  text.split(',').map((name) => name.trim().toLocaleLowerCase('ru'));

/** Всё, на чём стоят прежние строки: фраза вне этого списка сказана в новом рассказе. */
interface Past {
  readonly marks: ReadonlySet<string>;
  /** Основания, на которых и сейчас, и раньше стоит ровно одна строка раздела. */
  readonly only: ReadonlySet<string>;
}

const basisOf = (line: PackageLine): string =>
  JSON.stringify([line.kind, line.group, [...marksOf(line)].sort()]);

function onlyLines(lines: readonly PackageLine[]): string[] {
  const all = lines.filter((line) => marksOf(line).length > 0).map(basisOf);
  return all.filter((basis) => all.indexOf(basis) === all.lastIndexOf(basis));
}

/** Число, о котором прежняя строка не говорила: другое дело или новый факт из нового рассказа. */
function saysNewNumber(next: PackageLine, old: PackageLine, past: Past): boolean {
  const values = (line: PackageLine) =>
    quantityFacts(consultantText(line)).map(({ value }) => value);
  const [now, before] = [values(next), values(old)];
  if (now.length > 0 && before.length > 0 && common(now, before) === 0) return true;
  const toldMore = marksOf(next).some((mark) => !past.marks.has(mark));
  return toldMore && now.some((value) => !before.includes(value));
}

/** Слова кандидата остались целиком, а после них встало новое из дополнения. */
const extendsOwn = (next: PackageLine, old: Pick<PackageLine, 'kept' | 'original' | 'text'>) => {
  const own = old.kept?.text ?? (old.original === undefined ? undefined : old.text);
  if (own === undefined || (next.kind !== 'about' && next.kind !== 'project')) return false;
  return next.text.startsWith(own) && /\p{L}/u.test(next.text.slice(own.length));
};

/** Насколько строка повторяет прежнюю; 0 — это другая строка. */
function likeness(next: PackageLine, old: PackageLine, past: Past): number {
  if (next.kind !== old.kind || next.group !== old.group) return 0;
  const [now, before] = [consultantText(next), consultantText(old)];
  const own = [old.kept?.text, old.text];
  if (now === before || (next.kind !== 'remove' && own.includes(now))) return 1;
  if (extendsOwn(next, old)) return 1;
  const [a, b] = [stems(now), stems(before)];
  const same = common(a, b);
  const overlap = same / (a.length + b.length - same || 1);
  const shared = common(marksOf(next), marksOf(old)) > 0;
  switch (next.kind) {
    case 'teamSize':
    case 'remove':
      return 0;
    case 'tools':
      return listed(now).every((name) => listed(before).includes(name)) ? 1 : 0;
    case 'skill':
      // Модель пишет тот же навык то сокращением, то полностью: решение о нём одно.
      if (sameSkill(now, before)) return Math.max(overlap, RETOLD_SHARE);
      return overlap >= (shared ? RETOLD_SHARE : 1) ? overlap : 0;
    // Раздел или место одно: сколько бы его ни переписали, это оно же.
    case 'about':
    case 'place':
      return shared ? Math.max(overlap, Number.EPSILON) : 0;
    default: {
      const share = same / (Math.min(a.length, b.length) || 1);
      const only = past.only.has(basisOf(next)) && basisOf(next) === basisOf(old);
      const enough = only ? ONLY_LINE_SHARE : shared ? RETOLD_SHARE : SAME_SHARE;
      if (!only && overlap < COMMON_SHARE) return 0;
      if (share < enough || saysNewNumber(next, old, past)) return 0;
      return overlap;
    }
  }
}

const linkOf = ({ continues, kept }: PackageLine): Link => ({
  ...(continues ? { continues } : {}),
  ...(kept ? { kept } : {}),
});

/** Что решено о строках внесённого или отменённого пакета; невнесённый решается на экране. */
function earlierLines(item: EarlierPackage): Earlier[] {
  const { id, status, lines } = item;
  const past = item.pastLines.map((line) => ({ line, link: linkOf(line) }));
  if (item.decidedMeanwhile) {
    const told = new Set([...lines, ...item.pastLines].flatMap(marksOf));
    const appliedWith = status === 'applied' ? { appliedWith: told } : {};
    const decided = lines.map((line) => ({ line, link: { kept: { off: true } }, ...appliedWith }));
    return [...decided, ...past];
  }
  if (status !== 'applied' && status !== 'reverted') {
    const open = lines.map((line) => {
      // Возвращённая после отмены строка уже стоит словами кандидата.
      const own = line.original === undefined ? undefined : { text: line.text };
      const kept = own || line.kept ? { ...own, ...line.kept } : undefined;
      return {
        line,
        link: {
          continues: [`${id}:${line.id}`, ...(line.continues ?? [])].slice(0, MAX_CONTINUED),
          ...(kept ? { kept } : {}),
        },
      };
    });
    return [...open, ...past];
  }
  const settled = lines.map((line) => {
    if (line.original === undefined) return { line, link: {} };
    // Внесённое своими словами уже стоит в профиле: вариант консультанта лёг бы рядом вторым.
    return { line, link: { kept: status === 'applied' ? { off: true } : { text: line.text } } };
  });
  return [...settled, ...past];
}

/** «Пекарня «Хлебный двор»» и «Хлебный двор» из той же фразы — одно новое место. */
function samePlaceNames(
  lines: readonly PackageLine[],
  earlier: readonly Earlier[],
): ReadonlyMap<string, string> {
  const places = earlier.filter(({ line }) => line.kind === 'place').map(({ line }) => line);
  return new Map(
    lines
      .filter(({ kind }) => kind === 'place')
      .flatMap((next) => {
        const name = stems(next.group);
        if (places.some((old) => old.group === next.group)) return [];
        const same = places.find((old) => {
          const before = stems(old.group);
          const shorter = Math.min(name.length, before.length);
          return (
            shorter > 0 &&
            common(name, before) === shorter &&
            common(marksOf(next), marksOf(old)) > 0
          );
        });
        return same ? [[next.group, same.group] as const] : [];
      }),
  );
}

/** «О себе» с новым фактом встаёт вместо внесённого только что, а не вторым текстом рядом с ним. */
function afterApplied(next: PackageLine, applied: PackageLine): PackageLine {
  if (next.aboutMode === 'all')
    return { ...next, previous: nextAbout(next.previous ?? '', applied) };
  const instead = next.aboutMode === applied.aboutMode && next.previous === applied.previous;
  return instead ? { ...next, aboutMode: 'paragraph', previous: applied.text } : next;
}

/** Новый результат из новой реплики с новыми словами: выключенный прежний его не прячет. */
function saysMoreThan(next: PackageLine, old: PackageLine, told: ReadonlySet<string>): boolean {
  if (next.kind !== 'result' && next.kind !== 'wish') return false;
  const known = stems(old.text);
  return (
    marksOf(next).some((mark) => !told.has(mark)) &&
    stems(next.text).some((stem) => !known.includes(stem))
  );
}

/**
 * Раздел и место узнаются по одной общей фразе. Если к ним добавилось новое, внесённое минуту назад
 * его не прячет: строка остаётся включённой.
 */
function continuedLine(
  next: PackageLine,
  matches: ReadonlyMap<string, Earlier>,
  all: readonly PackageLine[],
  told: ReadonlySet<string>,
): PackageLine {
  const old = matches.get(next.id);
  if (!old) return next;
  const { line, link, appliedWith } = old;
  const toldMore = appliedWith && marksOf(next).some((mark) => !appliedWith.has(mark));
  if (next.kind === 'about' && toldMore) return afterApplied(next, line);
  if (next.kind === 'place' && appliedWith) {
    const fresh = ({ id, dependsOn }: PackageLine) =>
      dependsOn === next.id && !matches.get(id)?.link.kept?.off;
    // Место уже в профиле: под прежним именем оно не заведётся второй раз, а новые строки встанут в него.
    if (toldMore || all.some(fresh)) return { ...next, text: line.text, fields: line.fields };
  }
  // Дополнение уже учло ручной текст и дописало или исправило его словами кандидата.
  if (link.kept?.off && saysMoreThan(next, line, told)) return next;
  if (next.kept?.text !== undefined)
    return { ...next, ...link, kept: { ...link.kept, ...next.kept } };
  return { ...next, ...link };
}

/** Какую прежнюю строку продолжает каждая новая; ключ — id новой. */
export function matchLines(
  lines: readonly PackageLine[],
  earlier: readonly PackageLine[],
): ReadonlyMap<string, PackageLine> {
  const { matches } = matched(
    lines,
    earlier.map((line) => ({ line, link: {} })),
  );
  return new Map([...matches].map(([id, { line }]) => [id, line]));
}

export function continueDecisions(
  lines: readonly PackageLine[],
  packages: readonly EarlierPackage[],
): ContinuedLines {
  const earlier = packages.flatMap(earlierLines);
  const { matches, taken } = matched(lines, earlier);
  const told = new Set(earlier.flatMap(({ line }) => marksOf(line)));
  return {
    lines: lines.map((line) => continuedLine(line, matches, lines, told)),
    pastLines: earlier
      .filter((old) => !taken.has(old) && (old.link.continues ?? old.link.kept))
      .map(({ line, link }) => ({ ...line, ...link }))
      .slice(0, PROFILE_PACKAGE_MAX_LINES),
  };
}

function matched(lines: readonly PackageLine[], earlier: readonly Earlier[]) {
  const names = samePlaceNames(lines, earlier);
  const named = lines.map((line) => ({ ...line, group: names.get(line.group) ?? line.group }));
  const before = new Set(onlyLines(earlier.map(({ line }) => line)));
  const past: Past = {
    marks: new Set(earlier.flatMap(({ line }) => marksOf(line))),
    only: new Set(onlyLines(named).filter((basis) => before.has(basis))),
  };
  const pairs = named
    .flatMap((next) => earlier.map((old) => ({ next, old, like: likeness(next, old.line, past) })))
    .filter(({ like }) => like > 0)
    .sort((left, right) => right.like - left.like);
  const matches = new Map<string, Earlier>();
  const taken = new Set<Earlier>();
  for (const { next, old } of pairs) {
    if (matches.has(next.id) || taken.has(old)) continue;
    matches.set(next.id, old);
    taken.add(old);
  }
  return { matches, taken };
}
