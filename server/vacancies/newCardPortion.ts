import { loadDailyCount, saveDailyCount } from './readingPosition';

const DAY_MS = 86_400_000;
function dailyLimit(envName: string, fallback: number): number {
  const raw = process.env[envName]?.trim();
  const set = raw ? Number(raw) : fallback;
  return Number.isInteger(set) && set >= 0 ? set : fallback;
}

/**
 * B911: сколько из нужных новых вакансий площадки входит в сегодняшнюю порцию: одно чтение и одна
 * запись на доску. Счёт по суткам UTC лежит только в базе: перезапуск и чтение из другого потока
 * его не обнуляют. Не прочитался или не записался — ноль, новые придут следующим чтением.
 */
export function takeNewCards(
  platform: string,
  envName: string,
  fallback: number,
  wanted: number,
  nowMs: number,
): number {
  if (wanted <= 0) return 0;
  const day = Math.floor(nowMs / DAY_MS);
  const used = loadDailyCount(platform, day);
  if (used === undefined) return 0;
  const allowed = Math.max(0, Math.min(wanted, dailyLimit(envName, fallback) - used));
  if (allowed === 0 || !saveDailyCount(platform, day, used + allowed)) return 0;
  return allowed;
}

/** Взятое и не открытое — обратно в порцию тех же суток; сбой записи только уменьшит порцию. */
export function returnNewCards(platform: string, count: number, takenAtMs: number): void {
  if (count <= 0) return;
  const day = Math.floor(takenAtMs / DAY_MS);
  const used = loadDailyCount(platform, day);
  // Сутки сменились (счёт за них уже чужой) — возвращать некуда.
  if (used) saveDailyCount(platform, day, Math.max(0, used - count));
}
