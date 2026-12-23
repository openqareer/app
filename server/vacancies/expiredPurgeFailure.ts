/**
 * B878: что писать в журнал о сбое чистки. Только код SQLite, его общее
 * название и шаг прохода: сообщения ошибок могут содержать данные людей.
 */
export type PurgeStage =
  'references' | 'cursor-read' | 'read' | 'people' | 'remove' | 'cursor-save' | 'cards';

const SQLITE_BUSY = 5;
const SQLITE_LOCKED = 6;

interface SqliteFailure {
  readonly name?: string;
  readonly code?: string;
  readonly errcode?: number;
  readonly errstr?: string;
}

export interface PurgeFailure {
  readonly errorName: string | undefined;
  readonly stage: PurgeStage;
  readonly code: string | undefined;
  readonly sqliteCode: number | undefined;
  readonly sqliteError: string | undefined;
}

export function purgeFailure(error: unknown, stage: PurgeStage): PurgeFailure {
  const { name, code, errcode, errstr } = error as SqliteFailure;
  return { errorName: name, stage, code, sqliteCode: errcode, sqliteError: errstr };
}

/** Базу занял другой писатель: ждать час незачем. */
export function isBusy(failure: PurgeFailure): boolean {
  const primary = (failure.sqliteCode ?? 0) & 0xff;
  return primary === SQLITE_BUSY || primary === SQLITE_LOCKED;
}
