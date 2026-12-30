/** `SQLITE_FULL`; расширенные коды несут его в младшем байте. */
const SQLITE_FULL = 13;

/** Запись отклонена из-за кончившегося места: SQLite или сама файловая система. */
export function isStorageFull(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const { code, errcode, errstr } = error as Error & {
    code?: unknown;
    errcode?: unknown;
    errstr?: string;
  };
  if (code === 'ENOSPC') return true;
  if (typeof errcode === 'number' && (errcode & 0xff) === SQLITE_FULL) return true;
  return /database or disk is full|\bENOSPC\b/u.test(errstr ?? error.message);
}
