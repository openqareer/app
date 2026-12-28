import { loadDailyCount, saveDailyCount } from './readingPosition';

const DAY_MS = 86_400_000;
function dailyLimit(envName: string, fallback: number): number {
  const raw = process.env[envName]?.trim();
  const set = raw ? Number(raw) : fallback;
  return Number.isInteger(set) && set >= 0 ? set : fallback;
}

/**
 * B911: ещё одна новая вакансия площадки в сегодняшнюю порцию. Счёт по суткам UTC лежит только
 * в базе: перезапуск и чтение из другого потока его не обнуляют. Не записался — новую не берём,
 * она придёт следующим чтением.
 */
export function takeNewCard(
  platform: string,
  envName: string,
  fallback: number,
  nowMs: number,
): boolean {
  const day = Math.floor(nowMs / DAY_MS);
  const used = loadDailyCount(platform, day);
  if (used === undefined || used >= dailyLimit(envName, fallback)) return false;
  return saveDailyCount(platform, day, used + 1);
}
