import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { createGunzip } from 'node:zlib';
import { readMmdbMetadata } from './mmdbReader';

const SOURCE = 'https://download.db-ip.com/free/dbip-city-lite-';
const DOWNLOAD_TIMEOUT_MS = 20 * 60_000;
/** City Lite в распакованном виде — около 130 МБ; всё сильно большее не наша база. */
const MAX_DATABASE_BYTES = 600 * 1024 * 1024;
const FIRST_RUN_DELAY_MS = 3 * 60_000;
const CHECK_EVERY_MS = 24 * 60 * 60_000;

export type GeoipUpdateResult = 'updated' | 'current' | 'failed';

export interface GeoipUpdateInput {
  readonly path: string;
  readonly fetch: typeof globalThis.fetch;
  readonly now: Date;
  readonly log: {
    info(fields: Record<string, unknown>, message: string): void;
    error(fields: Record<string, unknown>, message: string): void;
  };
}

function monthOf(now: Date, back: number): string {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1));
  return date.toISOString().slice(0, 7);
}

async function installedEdition(path: string): Promise<string | null> {
  if (!existsSync(path)) return null;
  return readFile(`${path}.edition`, 'utf8').catch(() => null);
}

function sizeLimit(): Transform {
  let total = 0;
  return new Transform({
    transform(chunk: Buffer, _encoding, done) {
      total += chunk.length;
      done(total > MAX_DATABASE_BYTES ? new Error('geoip_too_large') : null, chunk);
    },
  });
}

/** Скачивает во временный файл, проверяет и подменяет базу одним rename. `false` — выпуска нет. */
async function install(input: GeoipUpdateInput, edition: string): Promise<boolean> {
  const response = await input.fetch(`${SOURCE}${edition}.mmdb.gz`, {
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    // Источник отдаёт файл сразу; уход на другой адрес — сбой, а не повод идти следом.
    redirect: 'error',
  });
  if (response.status === 404) return false;
  if (!response.ok || !response.body) throw new Error(`geoip_http_${response.status}`);
  const part = `${input.path}.part`;
  try {
    await mkdir(dirname(input.path), { recursive: true });
    await pipeline(
      Readable.fromWeb(response.body as ReadableStream),
      createGunzip(),
      sizeLimit(),
      createWriteStream(part),
    );
    if (!/city/iu.test(readMmdbMetadata(part).databaseType)) throw new Error('geoip_not_city');
    await rename(part, input.path);
    await writeFile(`${input.path}.edition`, edition);
    return true;
  } finally {
    await rm(part, { force: true });
  }
}

/** Выпуск месяца, при 404 — предыдущий. Любой сбой оставляет прежнюю базу на месте. */
export async function updateGeoipDatabase(input: GeoipUpdateInput): Promise<GeoipUpdateResult> {
  try {
    const installed = await installedEdition(input.path);
    for (const edition of [monthOf(input.now, 0), monthOf(input.now, 1)]) {
      if (installed === edition) return 'current';
      if (await install(input, edition)) {
        input.log.info({ edition }, 'geoip-updated');
        return 'updated';
      }
    }
    throw new Error('geoip_edition_missing');
  } catch (error) {
    input.log.error(
      { reason: error instanceof Error ? error.message : 'unknown' },
      'geoip-update-failed',
    );
    return 'failed';
  }
}

/** Раз в сутки: скачивание идёт раз в месяц, неудача повторяется на следующий день. */
export function scheduleGeoipUpdate(path: string, log: GeoipUpdateInput['log']): () => void {
  const run = () => void updateGeoipDatabase({ path, fetch, now: new Date(), log });
  const first = setTimeout(run, FIRST_RUN_DELAY_MS);
  const repeat = setInterval(run, CHECK_EVERY_MS);
  first.unref();
  repeat.unref();
  return () => {
    clearTimeout(first);
    clearInterval(repeat);
  };
}
