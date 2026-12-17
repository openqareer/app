import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { afterEach, describe, expect, it } from 'vitest';
import { EMPTY_RESUME_DRAFT, resumeDraftSchema } from '../domain/resumeDraft';
import { rulesReaderProvenance } from '../domain/resumeReaderProvenance';
import { SealedText } from './sealedText';
import { RESUME_REVIEW_HIDDEN_MIGRATION } from './resumeReviewHiddenSchema';
import { MIGRATIONS } from './store/applyMigrations';
import { SqliteCandidateStore } from './sqliteCandidateStore';
import { SqliteResumeRepository } from './sqliteResumeRepository';

/**
 * Откат выката: прежняя версия читает запечатанный конверт строгой схемой {draft, reader} и
 * пишет резюме своим INSERT … ON CONFLICT без новой колонки. Всё, что записала новая версия,
 * обязано проходить её, а база без колонки обязана подняться и получить её.
 */
const KEY = Buffer.alloc(32, 4);
const previousEnvelopeSchema = z
  .object({
    draft: resumeDraftSchema,
    reader: z
      .object({
        method: z.enum(['model', 'rules']),
        model: z.string().nullable(),
        promptRevision: z.string().nullable(),
        readAt: z.string().datetime(),
      })
      .strict()
      .nullable(),
  })
  .strict();

const directories: string[] = [];
const stores: SqliteCandidateStore[] = [];
afterEach(() => {
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

function databasePath(): string {
  const directory = mkdtempSync(join(tmpdir(), 'oq-resume-rollback-'));
  directories.push(directory);
  return join(directory, 'candidates.sqlite');
}

function openStore(path: string) {
  const store = new SqliteCandidateStore({ databasePath: path, encryptionKey: KEY });
  stores.push(store);
  return store;
}

function savedResume(path: string) {
  const store = openStore(path);
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  store.commitResumeImport(candidate.id, {
    evidence: { sourceLabel: 'Импорт: файл', platform: 'file', sourceDigest: 'a'.repeat(64), entries: [] },
    draft: EMPTY_RESUME_DRAFT,
    reader: rulesReaderProvenance(),
  });
  return { store, candidateId: candidate.id };
}

function rawRow(path: string, candidateId: string) {
  const database = new DatabaseSync(path);
  try {
    return database
      .prepare('SELECT draft_cipher, review_hidden_at FROM resume_drafts WHERE candidate_id = ?')
      .get(candidateId) as { draft_cipher: string; review_hidden_at: string | null };
  } finally {
    database.close();
  }
}

const openEnvelope = (candidateId: string, cipher: string) =>
  JSON.parse(new SealedText(KEY).open(cipher, `candidate:${candidateId}:resume:draft`)) as unknown;

describe('B811: запись плашки совместима с откатом', () => {
  it('конверт после «Скрыть» читается прежней строгой схемой', () => {
    const path = databasePath();
    const { store, candidateId } = savedResume(path);

    store.setResumeReviewHidden(candidateId, true);
    store.saveResumeDraft(candidateId, EMPTY_RESUME_DRAFT, []);

    const row = rawRow(path, candidateId);
    expect(previousEnvelopeSchema.safeParse(openEnvelope(candidateId, row.draft_cipher)).success).toBe(true);
    expect(row.review_hidden_at).toEqual(expect.any(String));
  });

  it('прежний INSERT … ON CONFLICT колонку не трогает', () => {
    const path = databasePath();
    const { store, candidateId } = savedResume(path);
    store.setResumeReviewHidden(candidateId, true);
    const before = rawRow(path, candidateId);

    const database = new DatabaseSync(path);
    database
      .prepare(
        `INSERT INTO resume_drafts (candidate_id, draft_cipher, evidence_snapshot_cipher, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(candidate_id) DO UPDATE SET
           draft_cipher = excluded.draft_cipher,
           evidence_snapshot_cipher = excluded.evidence_snapshot_cipher,
           updated_at = excluded.updated_at`,
      )
      .run(candidateId, before.draft_cipher, 'x', 'now', 'now');
    database.close();

    expect(rawRow(path, candidateId).review_hidden_at).toBe(before.review_hidden_at);
  });

  it('база без колонки поднимается, получает её и читает прежние резюме', () => {
    const path = databasePath();
    const { store, candidateId } = savedResume(path);
    store.close();
    stores.splice(0);
    const database = new DatabaseSync(path);
    database.exec('ALTER TABLE resume_drafts DROP COLUMN review_hidden_at');
    // Пропуск миграций решает последняя версия: база откатывается целиком, вместе с таблицей
    // из более поздней миграции.
    database.exec('DROP TABLE payment_events');
    database.exec('DROP TABLE billing_price_currency');
    database.exec('DROP TABLE billing_fx_guard');
    for (const column of ['price_currency', 'price_minor', 'fx_rate', 'fx_rate_date', 'legal_version']) {
      database.exec(`ALTER TABLE billing_invoices DROP COLUMN ${column}`);
    }
    database
      .prepare('DELETE FROM schema_migrations WHERE version >= ?')
      .run(MIGRATIONS.indexOf(RESUME_REVIEW_HIDDEN_MIGRATION) + 1);
    database.close();

    const reopened = openStore(path);

    expect(reopened.getSnapshot(candidateId).resume).not.toBeNull();
    expect(reopened.resumeReviewHiddenAt(candidateId)).toBeNull();
    expect(reopened.setResumeReviewHidden(candidateId, true)).toBe(true);
    expect(rawRow(path, candidateId).review_hidden_at).toEqual(expect.any(String));
  });

  it('повторное открытие базы колонку не дублирует', () => {
    const path = databasePath();
    const { store } = savedResume(path);
    store.close();
    stores.splice(0);

    expect(() => openStore(path)).not.toThrow();
  });

  it('чтение и обычная запись черновика не требуют колонки: перепись и скрипты открывают базу без миграции слота', () => {
    const database = new DatabaseSync(':memory:');
    database.exec(
      'CREATE TABLE resume_drafts (candidate_id TEXT PRIMARY KEY, draft_cipher TEXT NOT NULL, evidence_snapshot_cipher TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL) STRICT',
    );
    const repository = new SqliteResumeRepository(database, new SealedText(KEY));

    const saved = repository.save('candidate-1', EMPTY_RESUME_DRAFT, [], rulesReaderProvenance());

    expect(repository.get('candidate-1')?.draft).toEqual(saved.draft);
    expect(repository.get('candidate-1')?.reader?.method).toBe('rules');
    database.close();
  });
});
