import type { DatabaseSync } from 'node:sqlite';
import type { ProfileEdit } from '../domain/candidateProfileEdits';
import { realSection, removalByRevert } from '../domain/revertedEdits';
import type { ProfileValueChange } from '../domain/profileChangeDiff';
import { PROFILE_PACKAGE_COMMAND_PREFIX, PROFILE_PACKAGE_SECTION } from './profilePackageKeys';
import type { SealedText } from './sealedText';
import { SqliteProfilePackageRepository } from './sqliteProfilePackageRepository';
import { memoryAssociatedData } from './store/shared';

interface EditRow {
  readonly id: string;
  readonly actor: string;
  readonly section: string;
  readonly item_id: string | null;
  readonly previous_cipher: string;
  readonly applied_cipher: string;
  readonly command_id: string | null;
  readonly created_at: string;
  readonly reverted_at: string | null;
}

interface DatedEdit {
  readonly at: string;
  readonly edit: ProfileEdit;
}

/** Правку консультанта кандидат принял сам; импорт и проверка навыка — не его правки. */
const CANDIDATE_ACTORS = new Set(['candidate', 'consultant']);

/**
 * Все действующие правки профиля от старых к новым, пакет консультанта — его отдельными правками.
 * «Вернуть» на записи импорта — тоже решение кандидата: прежнее значение дальше держит он.
 * «Вернуть» на добавленном своей правкой убирает его: из источника оно не возвращается.
 */
export function profileEdits(
  database: DatabaseSync,
  sealedText: SealedText,
  candidateId: string,
): ProfileEdit[] {
  const rows = database
    .prepare(
      `SELECT id, actor, section, item_id, previous_cipher, applied_cipher, command_id,
              created_at, reverted_at
       FROM profile_change_log
       WHERE candidate_id = ? AND kind = 'value'
       ORDER BY created_at, rowid`,
    )
    .all(candidateId) as unknown as EditRow[];
  const open = ({ id }: EditRow, field: string, cipher: string) =>
    sealedText.open(cipher, `candidate:${candidateId}:profile-change:${id}:${field}`);
  const dated = rows.flatMap((row): DatedEdit[] => {
    const at = row.created_at;
    if (row.section === PROFILE_PACKAGE_SECTION) {
      if (row.reverted_at !== null) return [];
      return packageEdits(database, sealedText, candidateId, row).map((edit) => ({ at, edit }));
    }
    const edit = {
      byCandidate: CANDIDATE_ACTORS.has(row.actor),
      section: realSection(row.section),
      itemId: row.item_id,
      previous: open(row, 'previous', row.previous_cipher),
      applied: open(row, 'applied', row.applied_cipher),
    };
    if (row.reverted_at === null) return [{ at, edit }];
    if (row.actor !== 'import') {
      return removalByRevert(edit).map((removal) => ({ at: row.reverted_at!, edit: removal }));
    }
    const undone = { ...edit, byCandidate: true, previous: edit.applied, applied: edit.previous };
    return [{ at, edit }, { at: row.reverted_at, edit: undone }];
  });
  // Сортировка устойчивая: правки одного мгновения остаются в порядке записи.
  return dated.sort((a, b) => a.at.localeCompare(b.at)).map(({ edit }) => edit);
}

function packageEdits(
  database: DatabaseSync,
  sealedText: SealedText,
  candidateId: string,
  { command_id: commandId }: EditRow,
): ProfileEdit[] {
  if (!commandId?.startsWith(PROFILE_PACKAGE_COMMAND_PREFIX)) return [];
  const stored = new SqliteProfilePackageRepository(database, sealedText).get(
    candidateId,
    commandId.slice(PROFILE_PACKAGE_COMMAND_PREFIX.length),
  );
  const changes: readonly ProfileValueChange[] = stored?.applied?.undo.changes ?? [];
  return changes.map(({ section, itemId, previous, applied }) => ({
    byCandidate: true,
    section,
    itemId,
    previous,
    applied,
  }));
}

/** Тексты фактов кандидата вместе со снятыми с профиля. */
export function factStatements(
  database: DatabaseSync,
  sealedText: SealedText,
  candidateId: string,
): Map<string, string> {
  const rows = database
    .prepare('SELECT id, statement_cipher FROM memory WHERE candidate_id = ?')
    .all(candidateId) as unknown as { id: string; statement_cipher: string }[];
  return new Map(
    rows.map((row) => [row.id, sealedText.open(row.statement_cipher, memoryAssociatedData(candidateId, row.id))]),
  );
}
