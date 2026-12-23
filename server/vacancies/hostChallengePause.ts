import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';

/** Хост и время, до которого его не спрашивать. */
export type PausedHosts = Readonly<Record<string, number>>;

export interface HostChallengePauses {
  load(): PausedHosts;
  save(hosts: PausedHosts): void;
}

function isPausedHosts(value: unknown): value is PausedHosts {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((until) => Number.isFinite(until))
  );
}

function warn(action: 'load' | 'save', error: unknown): void {
  const errorName = error instanceof Error ? error.name : 'unknown';
  console.warn(JSON.stringify({ event: 'host-challenge-pause-failed', action, errorName }));
}

/**
 * B886: паузы после проверки Cloudflare «вы не бот». В памяти они не переживали выкатку, и после
 * каждой мы снова стучались туда, где нам отказали. Занятая база чтение не роняет: пауза остаётся
 * в памяти.
 */
export function createHostChallengePauses(database: DatabaseSync): HostChallengePauses {
  let cursor: PassCursor<PausedHosts> | undefined;
  const open = (): PassCursor<PausedHosts> =>
    (cursor ??= createPassCursor(database, {
      name: 'text-host-challenge-pause',
      version: '1',
      accepts: isPausedHosts,
    }));
  return {
    load: () => {
      try {
        return open().load() ?? {};
      } catch (error: unknown) {
        warn('load', error);
        return {};
      }
    },
    save: (hosts) => {
      try {
        open().save(hosts);
      } catch (error: unknown) {
        warn('save', error);
      }
    },
  };
}
