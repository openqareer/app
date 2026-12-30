import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import type { ProfilePackageStatus } from '../../shared/profilePackage';
import {
  packageContentSchema,
  storedPackageContentSchema,
  type PackageContent,
} from '../domain/profilePackage';
import type { PackageUndo } from '../domain/profilePackageApply';
import type { FactTrustState } from './sqliteProfileChangeLogRepository';
import type { SealedText } from './sealedText';

/** B930: пакеты правок профиля. Тексты запечатаны; слов кандидата здесь нет, только id его реплик. */
export const PROFILE_PACKAGE_MIGRATION = `
CREATE TABLE IF NOT EXISTS profile_packages (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  message_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('preparing', 'proposed', 'applied', 'dismissed', 'reverted', 'failed')),
  content_cipher TEXT NOT NULL,
  applied_cipher TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (candidate_id, message_id)
) STRICT;
`;

/** След внесения: по нему пакет отменяется целиком. */
export interface AppliedPackageRecord {
  readonly changeId: string;
  readonly undo: PackageUndo;
  readonly created: readonly { readonly id: string; readonly statement: string }[];
  readonly removedFacts: readonly FactTrustState[];
  readonly count: number;
}

export interface StoredProfilePackage {
  readonly id: string;
  readonly messageId: string;
  readonly status: ProfilePackageStatus;
  readonly content: PackageContent;
  readonly applied: AppliedPackageRecord | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Сервер, который собирает пакет, обещает быть жив до этого времени; пусто — не собирает никто. */
  readonly claimedUntil?: string;
}

interface PackageRow {
  readonly id: string;
  readonly message_id: string;
  readonly status: ProfilePackageStatus;
  readonly content_cipher: string;
  readonly applied_cipher: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

const factState = z.object({ memoryId: z.string(), status: z.string(), confidence: z.string() });
const appliedSchema = z.object({
  changeId: z.string(),
  undo: z.object({ changes: z.array(z.unknown()), aboutLink: z.object({}).passthrough() }),
  created: z.array(z.object({ id: z.string(), statement: z.string() })),
  removedFacts: z.array(factState),
  count: z.number(),
});

const COLUMNS =
  'id, message_id, status, content_cipher, applied_cipher, created_at, updated_at';
const MAX_LISTED = 200;

/** Где пакет не сошёлся со схемой. Тексты ошибок сюда не идут: в них бывает кусок содержимого. */
const failureOf = (error: unknown): string => {
  if (error instanceof z.ZodError)
    return error.issues.map(({ code, path }) => `${code}:${path.join('.')}`).join(', ');
  return error instanceof Error ? error.name : 'unknown';
};

export class SqliteProfilePackageRepository {
  /** О пакете, который не читается, журнал узнаёт один раз: беседа опрашивает список постоянно. */
  private readonly reported = new Set<string>();

  constructor(
    private readonly database: DatabaseSync,
    private readonly sealedText: SealedText,
  ) {
    this.database.exec(PROFILE_PACKAGE_MIGRATION);
  }

  /** Пакет одной реплики один: повтор хода начинает его заново, решённый не трогает. */
  start(
    candidateId: string,
    id: string,
    messageId: string,
    origin: Pick<PackageContent, 'messageIds' | 'asked' | 'answeredFrom'>,
  ): boolean {
    const now = new Date().toISOString();
    // Состояние видно и у пакета, который не читается: место реплики занято, решённое не трогаем.
    const known = this.database
      .prepare('SELECT id, status FROM profile_packages WHERE candidate_id = ? AND message_id = ?')
      .get(candidateId, messageId) as { id: string; status: string } | undefined;
    if (known && known.status !== 'failed') return false;
    if (known) this.remove(candidateId, known.id);
    this.database
      .prepare(
        `INSERT INTO profile_packages
          (id, candidate_id, message_id, status, content_cipher, applied_cipher, created_at, updated_at)
         VALUES (?, ?, ?, 'preparing', ?, NULL, ?, ?)`,
      )
      .run(
        id,
        candidateId,
        messageId,
        this.seal(candidateId, id, 'content', {
          lines: [],
          droppedFactIds: [],
          ...origin,
        } satisfies PackageContent),
        now,
        now,
      );
    return true;
  }

  get(candidateId: string, id: string): StoredProfilePackage | null {
    const row = this.database
      .prepare(`SELECT ${COLUMNS} FROM profile_packages WHERE candidate_id = ? AND id = ?`)
      .get(candidateId, id) as unknown as PackageRow | undefined;
    return row ? this.read(candidateId, row) : null;
  }

  list(candidateId: string): StoredProfilePackage[] {
    const rows = this.database
      .prepare(
        `SELECT ${COLUMNS} FROM profile_packages WHERE candidate_id = ?
         ORDER BY created_at DESC, rowid DESC LIMIT ${MAX_LISTED}`,
      )
      .all(candidateId) as unknown as PackageRow[];
    return rows.flatMap((row) => this.read(candidateId, row) ?? []);
  }

  /** Меняет пакет, только если он ещё в ожидаемом состоянии. */
  update(
    candidateId: string,
    id: string,
    from: ProfilePackageStatus,
    next: {
      readonly status: ProfilePackageStatus;
      readonly content?: PackageContent;
      readonly applied?: AppliedPackageRecord | null;
    },
  ): boolean {
    const current = this.get(candidateId, id);
    if (!current || current.status !== from) return false;
    const applied = next.applied === undefined ? current.applied : next.applied;
    const result = this.database
      .prepare(
        `UPDATE profile_packages
         SET status = ?, content_cipher = ?, applied_cipher = ?, updated_at = ?
         WHERE candidate_id = ? AND id = ? AND status = ?`,
      )
      .run(
        next.status,
        this.seal(candidateId, id, 'content', packageContentSchema.parse(next.content ?? current.content)),
        applied ? this.seal(candidateId, id, 'applied', applied) : null,
        new Date().toISOString(),
        candidateId,
        id,
        from,
      );
    return Number(result.changes) > 0;
  }

  /** Реплики того разговора, где стоит эта: пакет другого разговора к нему не относится. */
  conversationMessageIds(candidateId: string, messageId: string): string[] {
    const rows = this.database
      .prepare(
        `SELECT other.message_id AS id FROM consultant_conversation_messages AS own
         JOIN consultant_conversation_messages AS other
           ON other.candidate_id = own.candidate_id AND other.conversation_id = own.conversation_id
         WHERE own.candidate_id = ? AND own.message_id = ?`,
      )
      .all(candidateId, messageId) as { id: string }[];
    return rows.map((row) => row.id);
  }

  remove(candidateId: string, id: string): void {
    this.database
      .prepare('DELETE FROM profile_packages WHERE candidate_id = ? AND id = ?')
      .run(candidateId, id);
  }

  /** Один нечитаемый пакет не закрывает кандидату беседу: его как будто нет, строка в базе остаётся. */
  private read(candidateId: string, row: PackageRow): StoredProfilePackage | null {
    try {
      return this.map(candidateId, row);
    } catch (error) {
      if (!this.reported.has(row.id)) {
        this.reported.add(row.id);
        console.warn(
          JSON.stringify({
            event: 'profile-package-unreadable',
            packageId: row.id,
            reason: failureOf(error),
          }),
        );
      }
      return null;
    }
  }

  private map(candidateId: string, row: PackageRow): StoredProfilePackage {
    const open = (part: 'content' | 'applied', cipher: string): unknown =>
      JSON.parse(this.sealedText.open(cipher, associatedData(candidateId, row.id, part)));
    return {
      id: row.id,
      messageId: row.message_id,
      status: row.status,
      content: storedPackageContentSchema.parse(open('content', row.content_cipher)),
      applied: row.applied_cipher
        ? (appliedSchema.parse(open('applied', row.applied_cipher)) as unknown as AppliedPackageRecord)
        : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private seal(
    candidateId: string,
    id: string,
    part: 'content' | 'applied',
    value: PackageContent | AppliedPackageRecord,
  ): string {
    return this.sealedText.seal(JSON.stringify(value), associatedData(candidateId, id, part));
  }
}

const associatedData = (candidateId: string, id: string, part: string): string =>
  `candidate:${candidateId}:profile-package:${id}:${part}`;
