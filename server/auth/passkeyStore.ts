import { createHash, randomBytes, randomUUID } from 'node:crypto';

const CHALLENGE_MS = 5 * 60_000;
const TOKEN_PATTERN = /^oqp_[A-Za-z0-9_-]{40,}$/u;

export type PasskeyPurpose = 'register' | 'login';

export interface StoredPasskey {
  readonly id: string;
  readonly userId: string;
  /** Имя входа владельца: по нему вход проверяет флаг нового кабинета. */
  readonly username: string;
  readonly credentialId: string;
  readonly publicKey: Uint8Array<ArrayBuffer>;
  readonly signCount: number;
  readonly transports: readonly string[];
}

/** То, что видит владелец: название устройства и даты, без ключей. */
export interface PasskeySummary {
  readonly id: string;
  readonly deviceLabel: string | null;
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
}

export interface NewPasskey {
  readonly credentialId: string;
  readonly publicKey: Uint8Array;
  readonly signCount: number;
  readonly transports: readonly string[];
  readonly backedUp: boolean;
  readonly deviceLabel: string | null;
}

export interface PasskeyRow {
  readonly id: string;
  readonly user_id: string;
  readonly username: string;
  readonly credential_id: string;
  readonly public_key: Uint8Array;
  readonly sign_count: number;
  readonly transports_json: string;
}

export interface PasskeyListRow {
  readonly id: string;
  readonly device_label: string | null;
  readonly created_at: string;
  readonly last_used_at: string | null;
}

export interface ChallengeRow {
  readonly user_id: string | null;
  readonly purpose: PasskeyPurpose;
  readonly challenge: string;
  readonly expires_at: string;
}

export interface NewPasskeyRow {
  readonly id: string;
  readonly userId: string;
  readonly key: NewPasskey;
  readonly createdAt: string;
}

/**
 * Хранение ключей доступа (B859): SQLite и PostgreSQL за одним интерфейсом и одним контрактным
 * набором. Одноразовость держат условные операции: `takeChallenge` и `recordUse` атомарны.
 */
export interface PasskeyPersistence {
  /** Чистит истёкшие вызовы и добавляет новый — одной операцией. */
  createChallenge(
    tokenHash: string,
    userId: string | null,
    purpose: PasskeyPurpose,
    challenge: string,
    expiresAt: string,
    now: string,
  ): Promise<void>;
  /** Удаляет и отдаёт вызов: из двух одновременных запросов строку получит один. */
  takeChallenge(tokenHash: string): Promise<ChallengeRow | null>;
  /** `false`, если такой `credential_id` уже есть. */
  addKey(row: NewPasskeyRow): Promise<boolean>;
  list(userId: string): Promise<PasskeyListRow[]>;
  credentialRows(userId: string): Promise<Array<{ credential_id: string; transports_json: string }>>;
  findByCredentialId(credentialId: string): Promise<PasskeyRow | null>;
  recordUse(id: string, previousCount: number, newCount: number, now: string): Promise<boolean>;
  remove(userId: string, id: string): Promise<boolean>;
  close(): Promise<void>;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

function parseTransports(json: string): string[] {
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

/** B755: ключи доступа пользователя и одноразовые вызовы (5 минут, в базе только отпечаток токена). */
export class PasskeyStore {
  constructor(private readonly storage: PasskeyPersistence) {}

  close(): Promise<void> {
    return this.storage.close();
  }

  /** Вызов для регистрации (с пользователем) или входа (`userId = null`); клиенту уходит только токен. */
  async createChallenge(
    purpose: PasskeyPurpose,
    userId: string | null,
    challenge: string,
    now: Date,
  ): Promise<string> {
    const token = `oqp_${randomBytes(32).toString('base64url')}`;
    await this.storage.createChallenge(
      hashToken(token),
      userId,
      purpose,
      challenge,
      new Date(now.getTime() + CHALLENGE_MS).toISOString(),
      now.toISOString(),
    );
    return token;
  }

  /** Вызов отдаётся один раз: строка удаляется при чтении, просроченный и чужой по назначению не отдаётся. */
  async takeChallenge(
    token: string,
    purpose: PasskeyPurpose,
    now: Date,
  ): Promise<{ readonly userId: string | null; readonly challenge: string } | null> {
    if (!TOKEN_PATTERN.test(token)) return null;
    const row = await this.storage.takeChallenge(hashToken(token));
    if (!row || row.purpose !== purpose || row.expires_at <= now.toISOString()) return null;
    return { userId: row.user_id, challenge: row.challenge };
  }

  async add(userId: string, key: NewPasskey, now: Date): Promise<string | null> {
    const id = randomUUID();
    const added = await this.storage.addKey({ id, userId, key, createdAt: now.toISOString() });
    return added ? id : null;
  }

  async list(userId: string): Promise<PasskeySummary[]> {
    const rows = await this.storage.list(userId);
    return rows.map((row) => ({
      id: row.id,
      deviceLabel: row.device_label,
      createdAt: row.created_at,
      lastUsedAt: row.last_used_at,
    }));
  }

  async credentialIdsOf(
    userId: string,
  ): Promise<Array<{ readonly id: string; readonly transports: readonly string[] }>> {
    const rows = await this.storage.credentialRows(userId);
    return rows.map((row) => ({
      id: row.credential_id,
      transports: parseTransports(row.transports_json),
    }));
  }

  async findByCredentialId(credentialId: string): Promise<StoredPasskey | null> {
    const row = await this.storage.findByCredentialId(credentialId);
    return row
      ? {
          id: row.id,
          userId: row.user_id,
          username: row.username,
          credentialId: row.credential_id,
          publicKey: Uint8Array.from(row.public_key),
          signCount: Number(row.sign_count),
          transports: parseTransports(row.transports_json),
        }
      : null;
  }

  /** Счётчик меняется только с того значения, что мы прочли: две одновременные проверки одного ключа не проходят обе. */
  recordUse(id: string, previousCount: number, newCount: number, now: Date): Promise<boolean> {
    return this.storage.recordUse(id, previousCount, newCount, now.toISOString());
  }

  /** Удаляет ключ только у владельца; чужой или несуществующий — `false`. */
  remove(userId: string, id: string): Promise<boolean> {
    return this.storage.remove(userId, id);
  }
}
