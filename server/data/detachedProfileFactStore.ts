import type { DatabaseSync } from 'node:sqlite';
import { detachedFacts, heldFactIds, isProfileRecord } from '../domain/detachedProfileFacts';
import type { ResumeDraft } from '../domain/resumeDraft';
import type { SealedText } from './sealedText';
import { memoryAssociatedData } from './store/shared';

/**
 * Факты, которые ушли из памяти вместе с местом работы или прежней редакцией записи. Строка
 * `memory` получает статус `deleted`, а прежний статус лежит здесь: «Отменить» возвращает факт.
 */
export const DETACHED_PROFILE_FACTS_MIGRATION = `
CREATE TABLE IF NOT EXISTS detached_profile_facts (
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  memory_id TEXT NOT NULL,
  experience_id TEXT,
  previous_status TEXT NOT NULL,
  detached_at TEXT NOT NULL,
  PRIMARY KEY (candidate_id, memory_id)
) STRICT;
`;

interface DetachedRow {
  readonly memory_id: string;
  readonly experience_id: string | null;
  readonly previous_status: string;
}

export class DetachedProfileFactStore {
  constructor(
    private readonly database: DatabaseSync,
    private readonly sealedText: SealedText,
  ) {
    this.database.exec(DETACHED_PROFILE_FACTS_MIGRATION);
  }

  /** Возвращает факты, за которые держится этот черновик. Отдаёт их id: они снова в памяти. */
  restore(candidateId: string, draft: ResumeDraft): string[] {
    const rows = this.rows(candidateId);
    if (rows.length === 0) return [];
    const held = heldFactIds(draft);
    const places = new Set(draft.experience.map((place) => place.id));
    const back = rows.filter(
      (row) =>
        held.has(row.memory_id) || (row.experience_id !== null && places.has(row.experience_id)),
    );
    for (const row of back) this.setStatus(candidateId, row.memory_id, row.previous_status);
    return back.map((row) => row.memory_id);
  }

  /** Приводит память к сохранённому профилю: ушедшее снимает, вернувшееся возвращает. */
  sync(candidateId: string, previous: ResumeDraft | undefined, next: ResumeDraft): void {
    const back = new Set(this.restore(candidateId, next));
    this.forget(candidateId, [...back]);
    for (const row of this.rows(candidateId)) {
      this.setStatus(candidateId, row.memory_id, 'deleted');
    }
    for (const { memoryId, experienceId } of detachedFacts(previous, next)) {
      this.detach(candidateId, memoryId, experienceId);
    }
  }

  /** Факт отвергнут насовсем: возвращать его вместе с местом нельзя. */
  forget(candidateId: string, memoryIds: readonly string[]): void {
    const forget = this.database.prepare(
      'DELETE FROM detached_profile_facts WHERE candidate_id = ? AND memory_id = ?',
    );
    for (const memoryId of memoryIds) forget.run(candidateId, memoryId);
  }

  /** Снимает факт из памяти; вместе с местом `experienceId` он вернётся. */
  detach(candidateId: string, memoryId: string, experienceId: string | null): void {
    const row = this.database
      .prepare(
        `SELECT status, statement_cipher FROM memory
         WHERE candidate_id = ? AND id = ? AND status != 'deleted'`,
      )
      .get(candidateId, memoryId) as { status: string; statement_cipher: string } | undefined;
    if (!row) return;
    // Запись заменена новой редакцией — уходит копия полей, а не слова кандидата из беседы.
    if (experienceId === null) {
      const data = memoryAssociatedData(candidateId, memoryId);
      const statement = this.sealedText.open(row.statement_cipher, data);
      if (!isProfileRecord({ id: memoryId, statement })) return;
    }
    this.database
      .prepare(
        `INSERT OR REPLACE INTO detached_profile_facts
          (candidate_id, memory_id, experience_id, previous_status, detached_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(candidateId, memoryId, experienceId, row.status, new Date().toISOString());
    this.setStatus(candidateId, memoryId, 'deleted');
  }

  private setStatus(candidateId: string, memoryId: string, status: string): void {
    this.database
      .prepare(
        `UPDATE memory SET status = ?, updated_at = ?
         WHERE candidate_id = ? AND id = ? AND status != ?`,
      )
      .run(status, new Date().toISOString(), candidateId, memoryId, status);
  }

  private rows(candidateId: string): DetachedRow[] {
    return this.database
      .prepare(
        `SELECT memory_id, experience_id, previous_status FROM detached_profile_facts
         WHERE candidate_id = ?`,
      )
      .all(candidateId) as unknown as DetachedRow[];
  }
}
