import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { SealedText } from '../data/sealedText';
import type { LetterFactMark } from '../domain/letterFreshness';
import { TEXT_VARIANT_SCHEMA } from './sqliteTextVariantRepository';

/** Ответ экрану письма, каким его показали кандидату, и профиль, с которым он написан. */
export interface StoredLetterText {
  readonly body: string;
  readonly data: Readonly<Record<string, unknown>>;
  readonly mark: LetterFactMark;
}

const KIND = 'letter_text';
const NO_WISH = JSON.stringify({ chips: [], text: '' });

interface Row {
  id: string;
  text_cipher: string;
  payload_cipher: string | null;
}

/**
 * Первое готовое письмо вакансии (B869). Лежит в `text_variants` под своим видом: те же ключи и
 * шифр, что у вариантов, поэтому выгрузка и удаление данных кандидата уже его включают.
 */
export class SqliteLetterTextRepository {
  private readonly sealedText: SealedText;

  constructor(
    private readonly database: DatabaseSync,
    encryptionKey: Buffer,
  ) {
    this.sealedText = new SealedText(encryptionKey);
    database.exec(TEXT_VARIANT_SCHEMA);
  }

  private scope(candidateId: string, subjectId: string, id: string): string {
    return `text-variant:${candidateId}:${KIND}:${subjectId}:${id}`;
  }

  private row(candidateId: string, subjectId: string): Row | undefined {
    return this.database
      .prepare(
        `SELECT id, text_cipher, payload_cipher FROM text_variants
         WHERE candidate_id = ? AND kind = ? AND subject_id = ? AND position = 1`,
      )
      .get(candidateId, KIND, subjectId) as Row | undefined;
  }

  /** Повреждённая строка — письма нет: оно собирается заново. */
  read(candidateId: string, subjectId: string): StoredLetterText | null {
    const row = this.row(candidateId, subjectId);
    if (!row?.payload_cipher) return null;
    try {
      const scope = this.scope(candidateId, subjectId, row.id);
      const payload = JSON.parse(this.sealedText.open(row.payload_cipher, scope)) as Pick<
        StoredLetterText,
        'data' | 'mark'
      >;
      return { body: this.sealedText.open(row.text_cipher, scope), ...payload };
    } catch {
      return null;
    }
  }

  save(candidateId: string, subjectId: string, letter: StoredLetterText): void {
    const id = this.row(candidateId, subjectId)?.id ?? randomUUID();
    const scope = this.scope(candidateId, subjectId, id);
    const payload = JSON.stringify({ data: letter.data, mark: letter.mark });
    this.database
      .prepare(
        `INSERT INTO text_variants
           (id, candidate_id, kind, subject_id, position, text_cipher, payload_cipher, wish_cipher, created_at)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)
         ON CONFLICT (candidate_id, kind, subject_id, position) DO UPDATE SET
           id = excluded.id, text_cipher = excluded.text_cipher, payload_cipher = excluded.payload_cipher,
           wish_cipher = excluded.wish_cipher, created_at = excluded.created_at`,
      )
      .run(
        id,
        candidateId,
        KIND,
        subjectId,
        this.sealedText.seal(letter.body, scope),
        this.sealedText.seal(payload, scope),
        this.sealedText.seal(NO_WISH, scope),
        new Date().toISOString(),
      );
  }
}
