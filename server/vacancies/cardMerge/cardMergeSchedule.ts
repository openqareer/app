/**
 * B910: такт пробной склейки карточек одного узла Oracle.
 * `OPENQAREER_CARD_MERGE`: `off` (по умолчанию) ничего, `count` считает без записи, `on` склеивает
 * по 20 карточек в минуту, `back` возвращает всё по журналу тем же темпом.
 */
import type { DatabaseSync } from 'node:sqlite';
import { readDiskCapacity } from '../diskCapacity';
import { CRITICAL_FREE_MB, hasWriteRoomMb } from '../diskGuard';
import { createLoopGate } from '../loopGate';
import { createWalGate } from '../textFillGuard';
import { revertCardMergeStep } from './cardMergeRevert';
import { CARD_MERGE_PLAN_LIMIT_MS, countCardMerge, mergeCardsStep } from './cardMergeStep';

export type CardMergeMode = 'off' | 'count' | 'on' | 'back';

export function cardMergeMode(value: string | undefined): CardMergeMode {
  return value === 'count' || value === 'on' || value === 'back' ? value : 'off';
}

/** Проба идёт на одном узле: Al Shirawi Group. Остальные только после её сверки. */
export const CARD_MERGE_NODE = 'eijc-fa-em2-oraclecloud-com';

const FIRST_STEP_MS = 4 * 60_000;
const BETWEEN_STEPS_MS = 60_000;
const REST_MS = 6 * 3_600_000;

type Log = {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
};

export interface CardMergeTickInput {
  readonly database: DatabaseSync;
  readonly mode: Exclude<CardMergeMode, 'off'>;
  readonly node: string;
  readonly log: Log;
  /** Копия карточек движка в памяти записала бы ушедшие назад. */
  readonly dropClusterSnapshot: () => void;
}

/** Один такт; `true` значит, что работа ещё есть. */
export function runCardMergeTick(input: CardMergeTickInput): boolean {
  const { database, mode, node, log } = input;
  if (mode === 'count') {
    log.info({ mode, node, ...countCardMerge(database, node) }, 'card-merge-count');
    return false;
  }
  if (mode === 'back') {
    const result = revertCardMergeStep(database);
    if (result.restored > 0) input.dropClusterSnapshot();
    log.info({ mode, node, ...result }, 'card-merge-reverted');
    return result.left > 0;
  }
  const result = mergeCardsStep(database, node);
  if (result.planMs > CARD_MERGE_PLAN_LIMIT_MS) {
    log.error({ mode, node, ...result }, 'card-merge-plan-too-slow');
    return false;
  }
  if (result.merged > 0) input.dropClusterSnapshot();
  log.info({ mode, node, ...result }, 'card-merge-step');
  return result.merged > 0 && result.planned > result.merged;
}

export function scheduleCardMerge(
  input: Omit<CardMergeTickInput, 'mode' | 'node'> & { readonly mode: CardMergeMode },
): void {
  const { database, mode, log } = input;
  if (mode === 'off') return;
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  const run = (): void => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      const ready = walOpen(wal) && hasWriteRoomMb(database, CRITICAL_FREE_MB) && loopFree();
      if (ready && !runCardMergeTick({ ...input, mode, node: CARD_MERGE_NODE })) delay = REST_MS;
    } catch (error: unknown) {
      log.error({ mode, message: (error as Error).message }, 'card-merge-failed');
      delay = REST_MS;
    }
    setTimeout(run, delay).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
