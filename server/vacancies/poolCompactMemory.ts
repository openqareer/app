/** B878: память обслуживания и сервера — для остановки уплотнения и для журнала его пауз. */
import { freemem } from 'node:os';

const MB = 1024 * 1024;

export interface CompactMemory {
  readonly rssMb: number;
  readonly heapUsedMb: number;
  /** Вне кучи главного потока; кучи других потоков тоже здесь (25.12 выросло именно это). */
  readonly outsideHeapMb: number;
  /** `MemAvailable`: с кешем файлов, который ядро отдаст. */
  readonly availableMb: number;
}

/** `undefined` — память не прочиталась: сколько её, неизвестно, и уплотнение ждёт. */
export function readCompactMemory(
  usage: () => NodeJS.MemoryUsage = process.memoryUsage,
  available: () => number = freemem,
): CompactMemory | undefined {
  try {
    const { rss, heapTotal, heapUsed } = usage();
    const free = available();
    if (![rss, heapTotal, heapUsed, free].every((value) => Number.isFinite(value) && value > 0))
      return undefined;
    return {
      rssMb: Math.round(rss / MB),
      heapUsedMb: Math.round(heapUsed / MB),
      outsideHeapMb: Math.round((rss - heapTotal) / MB),
      availableMb: Math.round(free / MB),
    };
  } catch {
    return undefined;
  }
}
