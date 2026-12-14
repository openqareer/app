import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { ApplicationNote } from '../../shared/applicationNote';
import type { SealedText } from './sealedText';
import { notesAssociatedData } from './sqliteApplicationRepository';
import { ApplicationNotFoundError } from './store/errors';

/**
 * B851: заметки к отклику (g20n). Новая таблица: прод-БД не переживает `ALTER TABLE` (B230).
 * Прежнее поле `applications.notes_cipher` переносится первой заметкой при первом чтении и
 * остаётся на месте. Удалённая заметка остаётся строкой без текста, чтобы перенос не вернул её.
 */
export interface ApplicationNoteMethods {
  listApplicationNotes(candidateId: string): ApplicationNote[];
  addApplicationNote(candidateId: string, applicationId: string, body: string): ApplicationNote;
  /** `null` — заметки нет или она чужая. */
  updateApplicationNote(candidateId: string, noteId: string, body: string): ApplicationNote | null;
  deleteApplicationNote(candidateId: string, noteId: string): boolean;
}

interface NoteRow {
  id: string;
  application_id: string;
  body_cipher: string;
  after_interview: number;
  noted_at: string;
}

interface NoteContext {
  readonly database: DatabaseSync;
  readonly sealedText: SealedText;
}

const LEGACY_PREFIX = 'legacy-';

function ensureSchema(database: DatabaseSync): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS application_notes (
      id TEXT PRIMARY KEY,
      candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
      application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      body_cipher TEXT,
      after_interview INTEGER NOT NULL DEFAULT 0,
      noted_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS application_notes_by_candidate
      ON application_notes(candidate_id, application_id);
  `);
}

function associatedData(candidateId: string, noteId: string): string {
  return `candidate:${candidateId}:application-note:${noteId}`;
}

function view({ sealedText }: NoteContext, candidateId: string, row: NoteRow): ApplicationNote {
  return {
    id: row.id,
    applicationId: row.application_id,
    body: sealedText.open(row.body_cipher, associatedData(candidateId, row.id)),
    afterInterview: row.after_interview === 1,
    notedAt: row.noted_at,
  };
}

function insert(context: NoteContext, candidateId: string, note: ApplicationNote): void {
  context.database
    .prepare(
      `INSERT OR IGNORE INTO application_notes
         (id, candidate_id, application_id, body_cipher, after_interview, noted_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      note.id,
      candidateId,
      note.applicationId,
      context.sealedText.seal(note.body, associatedData(candidateId, note.id)),
      note.afterInterview ? 1 : 0,
      note.notedAt,
      note.notedAt,
    );
}

/** Перенос прежнего поля: один раз на отклик, повторный вызов ничего не меняет. */
function carryOver(context: NoteContext, candidateId: string): void {
  const rows = context.database
    .prepare(
      `SELECT a.id, a.notes_cipher, a.updated_at FROM applications a
       WHERE a.candidate_id = ? AND a.notes_cipher IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM application_notes n WHERE n.id = ? || a.id)`,
    )
    .all(candidateId, LEGACY_PREFIX) as unknown as {
    id: string;
    notes_cipher: string;
    updated_at: string;
  }[];
  for (const row of rows) {
    const body = context.sealedText.open(
      row.notes_cipher,
      notesAssociatedData(candidateId, row.id),
    );
    insert(context, candidateId, {
      id: `${LEGACY_PREFIX}${row.id}`,
      applicationId: row.id,
      body,
      afterInterview: false,
      notedAt: row.updated_at,
    });
  }
}

/** Правка и удаление перенесённой заметки меняют и прежнее поле: двух версий текста нет. */
function syncLegacyField(
  { database, sealedText }: NoteContext,
  candidateId: string,
  noteId: string,
  body: string | null,
): void {
  if (!noteId.startsWith(LEGACY_PREFIX)) return;
  const applicationId = noteId.slice(LEGACY_PREFIX.length);
  const cipher =
    body === null ? null : sealedText.seal(body, notesAssociatedData(candidateId, applicationId));
  database
    .prepare('UPDATE applications SET notes_cipher = ? WHERE id = ? AND candidate_id = ?')
    .run(cipher, applicationId, candidateId);
}

function liveRow({ database }: NoteContext, candidateId: string, noteId: string): NoteRow | null {
  const row = database
    .prepare(
      `SELECT * FROM application_notes
       WHERE id = ? AND candidate_id = ? AND body_cipher IS NOT NULL`,
    )
    .get(noteId, candidateId) as unknown as NoteRow | undefined;
  return row ?? null;
}

function addNote(
  context: NoteContext,
  candidateId: string,
  applicationId: string,
  body: string,
): ApplicationNote {
  const { database } = context;
  const owned = database
    .prepare('SELECT 1 FROM applications WHERE id = ? AND candidate_id = ?')
    .get(applicationId, candidateId);
  if (!owned) throw new ApplicationNotFoundError(applicationId);
  carryOver(context, candidateId);
  const notedAt = new Date().toISOString();
  const interviewed = database
    .prepare(
      'SELECT 1 FROM application_interviews WHERE application_id = ? AND scheduled_at <= ?',
    )
    .get(applicationId, notedAt);
  const note = {
    id: randomUUID(),
    applicationId,
    body,
    afterInterview: Boolean(interviewed),
    notedAt,
  };
  insert(context, candidateId, note);
  return note;
}

export function createApplicationNoteMethods(
  database: DatabaseSync,
  sealedText: SealedText,
  requireCandidate: (candidateId: string) => void,
): ApplicationNoteMethods {
  ensureSchema(database);
  const context = { database, sealedText };
  return {
    listApplicationNotes(candidateId) {
      requireCandidate(candidateId);
      carryOver(context, candidateId);
      const rows = database
        .prepare(
          `SELECT * FROM application_notes
           WHERE candidate_id = ? AND body_cipher IS NOT NULL
           ORDER BY noted_at DESC, rowid DESC`,
        )
        .all(candidateId) as unknown as NoteRow[];
      return rows.map((row) => view(context, candidateId, row));
    },
    addApplicationNote(candidateId, applicationId, body) {
      requireCandidate(candidateId);
      return addNote(context, candidateId, applicationId, body);
    },
    updateApplicationNote(candidateId, noteId, body) {
      requireCandidate(candidateId);
      const row = liveRow(context, candidateId, noteId);
      if (!row) return null;
      database
        .prepare('UPDATE application_notes SET body_cipher = ?, updated_at = ? WHERE id = ?')
        .run(
          sealedText.seal(body, associatedData(candidateId, noteId)),
          new Date().toISOString(),
          noteId,
        );
      syncLegacyField(context, candidateId, noteId, body);
      return { ...view(context, candidateId, row), body };
    },
    deleteApplicationNote(candidateId, noteId) {
      requireCandidate(candidateId);
      if (!liveRow(context, candidateId, noteId)) return false;
      database
        .prepare('UPDATE application_notes SET body_cipher = NULL, updated_at = ? WHERE id = ?')
        .run(new Date().toISOString(), noteId);
      syncLegacyField(context, candidateId, noteId, null);
      return true;
    },
  };
}

declare module './sqliteCandidateStore' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface SqliteCandidateStore extends ApplicationNoteMethods {}
}
