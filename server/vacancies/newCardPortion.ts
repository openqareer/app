import { loadDailyCount, saveDailyCount } from './readingPosition';

const DAY_MS = 86_400_000;
/** Счёт, который не удалось записать в занятую базу. */
const unsaved = new Map<string, { day: number; used: number }>();

function dailyLimit(envName: string, fallback: number): number {
  const raw = process.env[envName]?.trim();
  const set = raw ? Number(raw) : fallback;
  return Number.isInteger(set) && set >= 0 ? set : fallback;
}

/**
 * B911: ещё одна новая вакансия площадки в сегодняшнюю порцию. Счёт по суткам UTC хранится
 * в базе: перезапуск службы и чтение из другого потока его не обнуляют.
 */
export function takeNewCard(
  platform: string,
  envName: string,
  fallback: number,
  nowMs: number,
): boolean {
  const day = Math.floor(nowMs / DAY_MS);
  const held = unsaved.get(platform);
  const used = Math.max(loadDailyCount(platform, day) ?? 0, held?.day === day ? held.used : 0);
  if (used >= dailyLimit(envName, fallback)) return false;
  if (saveDailyCount(platform, day, used + 1)) unsaved.delete(platform);
  else unsaved.set(platform, { day, used: used + 1 });
  return true;
}
