import type { GoneStore } from './platforms/goneStore';

/**
 * B911: сколько вакансий за сутки снимает список доски там, где выпуск впервые делает чтения
 * полными: JazzHR, GoHire, ADP MyJobs и порция старых досок. Сбой площадки или разбора выглядит как много
 * пропаж сразу. Не поместившаяся доска только пополняется, снятие ждёт следующего чтения.
 * Счёт лежит в файле рядом с базой и переживает перезапуск.
 */
export const LIST_REMOVALS_PER_DAY = 1_500;
const DAY_MS = 24 * 60 * 60_000;

/** 0 останавливает эти снятия, неразборчивое значение — тоже. */
export function listRemovalsPerDay(env: NodeJS.ProcessEnv = process.env): number {
  const value = Number(env.OPENQAREER_LIST_REMOVALS_PER_DAY ?? LIST_REMOVALS_PER_DAY);
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

export type RemovalGroup = 'jazzhr' | 'gohire' | 'adpmyjobs' | 'aged';

/** Своё число в сутки у каждой группы; остальные доски снимают как прежде. */
export function removalGroup(sourceId: string, fromPortion: boolean): RemovalGroup | undefined {
  const platform = /^(?:ats|src-fh)-(jazzhr|gohire|adpmyjobs)-/u.exec(sourceId)?.[1];
  if (platform === 'jazzhr' || platform === 'gohire' || platform === 'adpmyjobs') return platform;
  return fromPortion ? 'aged' : undefined;
}

/** Списывает пропавших доски целиком; `false` — в сутки не помещаются, доска остаётся целой. */
export function takeListRemovalRoom(
  store: GoneStore,
  group: RemovalGroup,
  { sourceId, missing, nowMs }: { sourceId: string; missing: number; nowMs: number },
): boolean {
  if (missing === 0) return true;
  const day = Math.floor(nowMs / DAY_MS);
  const [countKey, dayKey] = [`list_${group}`, `list_${group}_day`];
  const used = store.get(dayKey) === day ? (store.get(countKey) ?? 0) : 0;
  const allowed = used + missing <= listRemovalsPerDay();
  if (allowed) {
    store.set(dayKey, day);
    store.set(countKey, used + missing);
    store.flush();
  }
  const event = allowed ? 'list_removal' : 'list_removal_held';
  console.info(JSON.stringify({ event, group, sourceId, missing, usedToday: used }));
  return allowed;
}
