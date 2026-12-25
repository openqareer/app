import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { PLATFORM_CHECK_WITH_SITE, widenCheck } from '../data/widenCheck';
import { AUTO_APPLY_CHECKED_NOT_SENT } from '../../shared/autoApply';
import type {
  CandidateActionKind,
  CandidateActionPlatform,
  CandidateActionUsageSummary,
  CandidateLinkedinSafetyStopReason,
} from '../../shared/candidateActionPolicy';
import { isCandidateLinkedinSafetyStopReason } from '../../shared/candidateActionPolicy';
import { vacancyKeyHash } from '../domain/vacancyKeys';

export type CandidateLinkedinSafetyStopPublicReason =
  CandidateLinkedinSafetyStopReason | 'manual_pause' | 'platform_pause';

export interface CandidateLinkedinSafetyStopStatus {
  readonly paused: boolean;
  readonly reason: CandidateLinkedinSafetyStopPublicReason | null;
  readonly canResume: boolean;
  readonly updatedAt: string | null;
}

export interface StoredActionReceipt {
  readonly id: string;
  readonly batchId: string;
  readonly candidateId: string;
  readonly platform: CandidateActionPlatform;
  readonly actionKind: CandidateActionKind;
  readonly status: 'pending' | 'delivered' | 'attempted' | 'failed';
  readonly applicationId?: string | null;
  readonly failureCode?: string | null;
  readonly executedAt: string;
  readonly createdAt: string;
}

export interface RecordActionReceiptInput {
  readonly id?: string;
  readonly batchId: string;
  readonly candidateId: string;
  readonly platform: CandidateActionPlatform;
  readonly actionKind: CandidateActionKind;
  readonly status: 'pending' | 'delivered' | 'attempted' | 'failed';
  readonly applicationId?: string | null;
  readonly failureCode?: string | null;
  readonly executedAt?: string;
}

interface ActionReceiptRow {
  id: string;
  batch_id: string;
  candidate_id: string;
  platform: CandidateActionPlatform;
  action_kind: CandidateActionKind;
  status: 'pending' | 'delivered' | 'attempted' | 'failed';
  application_id: string | null;
  target_url: string;
  confirmation_url: string | null;
  snapshot_hash: string | null;
  letter_version: string | null;
  letter_cipher: string | null;
  resume_version: string | null;
  resume_id: string | null;
  failure_code: string | null;
  executed_at: string;
  created_at: string;
}

interface DailyUsageRow {
  candidate_id: string;
  local_date: string;
  hh_applies_count: number;
  linkedin_easy_applies_count: number;
  hh_boosts_count: number;
  last_hh_boost_at: string | null;
}

const RECEIPTS = 'candidate_action_receipts';
const BY_HAND_OWNER = 'by-hand';
/** B922: отклик через форму работодателя. */
const ACTION_KIND_CHECK_WITH_SITE = {
  from: "action_kind IN ('hh_apply', 'hh_resume_boost', 'linkedin_easy_apply')",
  to: "action_kind IN ('hh_apply', 'hh_resume_boost', 'linkedin_easy_apply', 'site_apply')",
} as const;

export const CANDIDATE_ACTION_SCHEMA = `
CREATE TABLE IF NOT EXISTS candidate_action_batches (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'partial_failure', 'aborted')),
  confirmed_at TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS candidate_action_receipts (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('hh', 'linkedin', 'site')),
  action_kind TEXT NOT NULL CHECK (action_kind IN ('hh_apply', 'hh_resume_boost', 'linkedin_easy_apply', 'site_apply')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'delivered', 'attempted', 'failed')),
  application_id TEXT,
  target_url TEXT NOT NULL,
  confirmation_url TEXT,
  snapshot_hash TEXT,
  letter_version TEXT,
  letter_cipher TEXT,
  resume_version TEXT,
  resume_id TEXT,
  failure_code TEXT,
  executed_at TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS idx_candidate_action_receipts_cand
  ON candidate_action_receipts(candidate_id, executed_at DESC);

CREATE TABLE IF NOT EXISTS candidate_action_kill_switches (
  scope TEXT PRIMARY KEY,
  active INTEGER NOT NULL CHECK (active IN (0, 1)),
  reason TEXT,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS candidate_action_daily_usage (
  candidate_id TEXT NOT NULL,
  local_date TEXT NOT NULL,
  hh_applies_count INTEGER NOT NULL DEFAULT 0,
  linkedin_easy_applies_count INTEGER NOT NULL DEFAULT 0,
  hh_boosts_count INTEGER NOT NULL DEFAULT 0,
  last_hh_boost_at TEXT,
  PRIMARY KEY (candidate_id, local_date)
) STRICT;

CREATE TABLE IF NOT EXISTS candidate_vacancy_sends (
  candidate_id TEXT NOT NULL,
  vacancy_key TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (candidate_id, vacancy_key)
) STRICT;

CREATE TABLE IF NOT EXISTS candidate_send_checks (
  candidate_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('hh', 'linkedin', 'site')),
  posting_id TEXT,
  state TEXT NOT NULL CHECK (state IN ('open', 'unknown', 'not_sent', 'sent')),
  tries INTEGER NOT NULL,
  last_at TEXT,
  next_at TEXT NOT NULL,
  seen_at TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (candidate_id, item_id)
) STRICT;
`;

export class SqliteCandidateActionRepository {
  private readonly database: DatabaseSync;
  private readonly ownsDatabase: boolean;

  constructor(options: DatabaseSync | { databasePath: string }) {
    if (options instanceof DatabaseSync) {
      this.database = options;
      this.ownsDatabase = false;
    } else {
      this.database = new DatabaseSync(options.databasePath);
      this.database.exec('PRAGMA journal_mode = WAL;');
      this.ownsDatabase = true;
    }
    applySqliteBusyTimeout(this.database);
    this.database.exec(CANDIDATE_ACTION_SCHEMA);
    this.migrateReceiptStatusConstraint();
    widenCheck(this.database, { table: RECEIPTS, ...PLATFORM_CHECK_WITH_SITE });
    widenCheck(this.database, { table: RECEIPTS, ...ACTION_KIND_CHECK_WITH_SITE });
    this.clearRetiredActionPayloads();
    this.normalizeStoredFailureCodes();
  }

  close(): void {
    if (this.ownsDatabase) {
      try {
        this.database.close();
      } catch {
        // Ignore if database is already closed
      }
    }
  }

  getDatabase(): DatabaseSync {
    return this.database;
  }

  private migrateReceiptStatusConstraint(): void {
    const row = this.database
      .prepare(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'candidate_action_receipts'",
      )
      .get() as { sql?: string } | undefined;
    if (row?.sql?.includes("'failed'") && row.sql.includes("'pending'")) return;

    this.database.exec(`
      BEGIN IMMEDIATE;
      ALTER TABLE candidate_action_receipts RENAME TO candidate_action_receipts_legacy;
      CREATE TABLE candidate_action_receipts (
        id TEXT PRIMARY KEY,
        batch_id TEXT NOT NULL,
        candidate_id TEXT NOT NULL,
        platform TEXT NOT NULL CHECK (platform IN ('hh', 'linkedin', 'site')),
        action_kind TEXT NOT NULL CHECK (action_kind IN ('hh_apply', 'hh_resume_boost', 'linkedin_easy_apply', 'site_apply')),
        status TEXT NOT NULL CHECK (status IN ('pending', 'delivered', 'attempted', 'failed')),
        application_id TEXT,
        target_url TEXT NOT NULL,
        confirmation_url TEXT,
        snapshot_hash TEXT,
        letter_version TEXT,
        letter_cipher TEXT,
        resume_version TEXT,
        resume_id TEXT,
        failure_code TEXT,
        executed_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      ) STRICT;
      INSERT INTO candidate_action_receipts (
        id, batch_id, candidate_id, platform, action_kind, status, application_id,
        target_url, confirmation_url, snapshot_hash, letter_version, letter_cipher,
        resume_version, resume_id, failure_code, executed_at, created_at
      )
      SELECT id, batch_id, candidate_id, platform, action_kind, status, application_id,
        '', NULL, NULL, NULL, NULL, NULL, NULL, failure_code, executed_at, created_at
      FROM candidate_action_receipts_legacy;
      DROP TABLE candidate_action_receipts_legacy;
      CREATE INDEX IF NOT EXISTS idx_candidate_action_receipts_cand
        ON candidate_action_receipts(candidate_id, executed_at DESC);
      COMMIT;
    `);
  }

  /** Retired action payloads are unnecessary after the receipt is written. */
  private clearRetiredActionPayloads(): void {
    this.database
      .prepare(
        `UPDATE candidate_action_receipts
         SET target_url = '', confirmation_url = NULL, snapshot_hash = NULL,
             letter_version = NULL, letter_cipher = NULL, resume_version = NULL, resume_id = NULL
         WHERE target_url <> '' OR confirmation_url IS NOT NULL OR snapshot_hash IS NOT NULL
            OR letter_version IS NOT NULL OR letter_cipher IS NOT NULL
            OR resume_version IS NOT NULL OR resume_id IS NOT NULL`,
      )
      .run();
  }

  private normalizeStoredFailureCodes(): void {
    const rows = this.database
      .prepare(
        'SELECT id, failure_code FROM candidate_action_receipts WHERE failure_code IS NOT NULL',
      )
      .all() as Array<{ id: string; failure_code: string }>;
    const normalize = this.database.prepare(
      "UPDATE candidate_action_receipts SET failure_code = 'legacy_failure' WHERE id = ?",
    );
    for (const row of rows) {
      if (!/^[a-z][a-z0-9_]{0,63}$/u.test(row.failure_code)) normalize.run(row.id);
    }
  }

  /** Один выключатель по точному scope: кто-то мог поставить его раньше нас (B665). */
  getKillSwitch(scope: string): { active: boolean; updatedAt: string; reason: string | null } | null {
    const row = this.database
      .prepare('SELECT active, updated_at, reason FROM candidate_action_kill_switches WHERE scope = ?')
      .get(scope) as { active: number; updated_at: string; reason: string | null } | undefined;
    return row ? { active: row.active === 1, updatedAt: row.updated_at, reason: row.reason } : null;
  }

  isKillSwitchActive(platform?: CandidateActionPlatform, candidateId?: string): boolean {
    const scopes = ['global'];
    if (platform && candidateId) scopes.push(`candidate:${candidateId}:${platform}`);
    if (platform) scopes.push(`platform:${platform}`);
    if (candidateId) scopes.push(`candidate:${candidateId}`);

    const placeholders = scopes.map(() => '?').join(', ');
    const row = this.database
      .prepare(
        `SELECT 1 FROM candidate_action_kill_switches WHERE scope IN (${placeholders}) AND active = 1 LIMIT 1`,
      )
      .get(...scopes);
    return Boolean(row);
  }

  getLinkedinSafetyStopStatus(candidateId: string): CandidateLinkedinSafetyStopStatus {
    const candidateLinkedinScope = `candidate:${candidateId}:linkedin`;
    const candidateScope = `candidate:${candidateId}`;
    const scopes = [
      { scope: candidateLinkedinScope, canResume: true, platformWide: false },
      { scope: candidateScope, canResume: false, platformWide: false },
      { scope: 'platform:linkedin', canResume: false, platformWide: true },
      { scope: 'global', canResume: false, platformWide: true },
    ];
    const query = this.database.prepare(
      'SELECT active, reason, updated_at FROM candidate_action_kill_switches WHERE scope = ?',
    );
    for (const item of scopes) {
      const row = query.get(item.scope) as
        { active: number; reason: string | null; updated_at: string } | undefined;
      if (row?.active !== 1) continue;
      const reason: CandidateLinkedinSafetyStopPublicReason = item.platformWide
        ? 'platform_pause'
        : isCandidateLinkedinSafetyStopReason(row.reason)
          ? row.reason
          : 'manual_pause';
      return { paused: true, reason, canResume: item.canResume, updatedAt: row.updated_at };
    }
    return { paused: false, reason: null, canResume: false, updatedAt: null };
  }

  setKillSwitch(scope: string, active: boolean, reason?: string): void {
    const now = new Date().toISOString();
    this.database
      .prepare(
        `INSERT INTO candidate_action_kill_switches (scope, active, reason, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(scope) DO UPDATE SET
           active = excluded.active,
           reason = excluded.reason,
           updated_at = excluded.updated_at`,
      )
      .run(scope, active ? 1 : 0, reason ?? null, now);
  }

  getDailyUsage(candidateId: string, localDate: string): CandidateActionUsageSummary {
    const row = this.database
      .prepare(
        `SELECT * FROM candidate_action_daily_usage WHERE candidate_id = ? AND local_date = ?`,
      )
      .get(candidateId, localDate) as DailyUsageRow | undefined;

    if (!row) {
      return {
        localDate,
        hhAppliesCount: 0,
        linkedinEasyAppliesCount: 0,
        hhBoostsCount: 0,
        lastHhBoostAt: null,
      };
    }
    return {
      localDate: row.local_date,
      hhAppliesCount: row.hh_applies_count,
      linkedinEasyAppliesCount: row.linkedin_easy_applies_count,
      hhBoostsCount: row.hh_boosts_count,
      lastHhBoostAt: row.last_hh_boost_at,
    };
  }

  recordActionUsage(
    candidateId: string,
    localDate: string,
    kind: CandidateActionKind,
    executedAt: string,
  ): void {
    const isHhApply = kind === 'hh_apply' ? 1 : 0;
    const isLinkedinApply = kind === 'linkedin_easy_apply' ? 1 : 0;
    const isHhBoost = kind === 'hh_resume_boost' ? 1 : 0;
    const lastBoostAt = isHhBoost ? executedAt : null;

    this.database
      .prepare(
        `INSERT INTO candidate_action_daily_usage
          (candidate_id, local_date, hh_applies_count, linkedin_easy_applies_count, hh_boosts_count, last_hh_boost_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(candidate_id, local_date) DO UPDATE SET
           hh_applies_count = hh_applies_count + excluded.hh_applies_count,
           linkedin_easy_applies_count = linkedin_easy_applies_count + excluded.linkedin_easy_applies_count,
           hh_boosts_count = hh_boosts_count + excluded.hh_boosts_count,
           last_hh_boost_at = COALESCE(excluded.last_hh_boost_at, candidate_action_daily_usage.last_hh_boost_at)`,
      )
      .run(candidateId, localDate, isHhApply, isLinkedinApply, isHhBoost, lastBoostAt);
  }

  createBatch(batchId: string, candidateId: string, confirmedAt: string): void {
    const now = new Date().toISOString();
    this.database
      .prepare(
        `INSERT INTO candidate_action_batches (id, candidate_id, status, confirmed_at, created_at)
         VALUES (?, ?, 'running', ?, ?)`,
      )
      .run(batchId, candidateId, confirmedAt, now);
  }

  createPendingReceipts(
    batchId: string,
    candidateId: string,
    actions: readonly {
      id: string;
      platform: CandidateActionPlatform;
      actionKind: CandidateActionKind;
      applicationId?: string | null;
    }[],
    executedAt: string,
  ): void {
    for (const action of actions) {
      this.recordReceipt({
        id: action.id,
        batchId,
        candidateId,
        platform: action.platform,
        actionKind: action.actionKind,
        status: 'pending',
        applicationId: action.applicationId,
        executedAt,
      });
    }
  }

  updateReceiptStatus(input: {
    id: string;
    batchId: string;
    candidateId: string;
    status: 'delivered' | 'attempted' | 'failed';
    failureCode?: string | null;
    executedAt: string;
  }): StoredActionReceipt {
    const result = this.database
      .prepare(
        `UPDATE candidate_action_receipts
         SET status = ?, failure_code = ?, executed_at = ?
         WHERE id = ? AND batch_id = ? AND candidate_id = ? AND status = 'pending'`,
      )
      .run(
        input.status,
        input.failureCode ?? null,
        input.executedAt,
        input.id,
        input.batchId,
        input.candidateId,
      );
    if (result.changes !== 1) throw new Error('candidate_action_pending_receipt_missing');
    const row = this.database
      .prepare('SELECT * FROM candidate_action_receipts WHERE id = ? AND candidate_id = ?')
      .get(input.id, input.candidateId) as ActionReceiptRow | undefined;
    if (!row) throw new Error('candidate_action_pending_receipt_missing');
    return mapReceiptRow(row);
  }

  /**
   * B922: вакансия закрепляется за одним откликом до отправки и навсегда. `false` — она уже за
   * другим. Вторую запись не пускает первичный ключ, поэтому двум окнам и серверам её не взять.
   */
  reserveVacancy(
    candidateId: string,
    ownerId: string,
    keys: readonly string[],
    at: string,
  ): boolean {
    const insert = this.database.prepare(
      `INSERT INTO candidate_vacancy_sends (candidate_id, vacancy_key, owner_id, created_at)
       VALUES (?, ?, ?, ?) ON CONFLICT(candidate_id, vacancy_key) DO NOTHING`,
    );
    this.database.exec('BEGIN IMMEDIATE');
    try {
      for (const key of keys)
        insert.run(candidateId, vacancyKeyHash(candidateId, key), ownerId, at);
      const isOurs = !this.isVacancyTaken(candidateId, ownerId, keys);
      this.database.exec(isOurs ? 'COMMIT' : 'ROLLBACK');
      return isOurs;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }

  /** B922: кандидат отправляет сам: вакансия переходит к нему, и автоотклик её больше не берёт. */
  takeVacancyByHand(candidateId: string, keys: readonly string[], at: string): void {
    const take = this.database.prepare(
      `INSERT INTO candidate_vacancy_sends (candidate_id, vacancy_key, owner_id, created_at)
       VALUES (?, ?, '${BY_HAND_OWNER}', ?)
       ON CONFLICT(candidate_id, vacancy_key) DO UPDATE SET owner_id = excluded.owner_id`,
    );
    for (const key of keys) take.run(candidateId, vacancyKeyHash(candidateId, key), at);
  }

  /** B922: вакансию уже отправлял другой отклик или сам кандидат. */
  isVacancyTaken(candidateId: string, ownerId: string, keys: readonly string[]): boolean {
    const other = this.database.prepare(
      'SELECT 1 FROM candidate_vacancy_sends WHERE candidate_id = ? AND vacancy_key = ? AND owner_id <> ?',
    );
    return keys.some(
      (key) => other.get(candidateId, vacancyKeyHash(candidateId, key), ownerId) !== undefined,
    );
  }

  /** B922: приложение прямо сейчас отправляет эту вакансию, хоть и под другой карточкой. */
  isVacancyBeingSent(candidateId: string, keys: readonly string[], since: Date): boolean {
    const open = this.database.prepare(
      `SELECT 1 FROM candidate_vacancy_sends AS sends
       JOIN candidate_action_receipts AS receipts
         ON receipts.id = sends.owner_id AND receipts.candidate_id = sends.candidate_id
       WHERE sends.candidate_id = ? AND sends.vacancy_key = ?
         AND receipts.status = 'pending' AND receipts.executed_at > ?`,
    );
    return keys.some(
      (key) => open.get(candidateId, vacancyKeyHash(candidateId, key), since.toISOString()) !== undefined,
    );
  }

  /**
   * B922: автоотклик на эту вакансию мог уйти: исход неизвестен или проверка его не нашла, а смотреть
   * могла и под другим аккаунтом. Рукой — только по слову кандидата; после него вакансия уже за ним.
   */
  mayHaveGone(candidateId: string, keys: readonly string[]): boolean {
    const unclear = this.database.prepare(
      `SELECT 1 FROM candidate_vacancy_sends AS sends
       JOIN candidate_action_receipts AS receipts
         ON receipts.id = sends.owner_id AND receipts.candidate_id = sends.candidate_id
       WHERE sends.candidate_id = ? AND sends.vacancy_key = ?
         AND (receipts.status = 'attempted' OR (receipts.status = 'failed' AND receipts.failure_code = ?))`,
    );
    return keys.some(
      (key) =>
        unclear.get(candidateId, vacancyKeyHash(candidateId, key), AUTO_APPLY_CHECKED_NOT_SENT) !== undefined,
    );
  }

  /** B922: незакрытые квитанции кандидата — действие начато, и его исход ещё не известен. */
  openReceipts(candidateId: string): readonly StoredActionReceipt[] {
    const rows = this.database
      .prepare(
        `SELECT * FROM candidate_action_receipts
         WHERE candidate_id = ? AND status = 'pending' ORDER BY executed_at, id`,
      )
      .all(candidateId) as unknown as ActionReceiptRow[];
    return rows.map(mapReceiptRow);
  }

  /** Закрытые квитанции площадки с этого времени, свежие первыми. */
  closedReceiptsSince(candidateId: string, platform: CandidateActionPlatform, since: Date): readonly StoredActionReceipt[] {
    const rows = this.database
      .prepare(
        `SELECT * FROM candidate_action_receipts
         WHERE candidate_id = ? AND executed_at >= ? AND platform = ? AND status <> 'pending'
         ORDER BY executed_at DESC, id`,
      )
      .all(candidateId, since.toISOString(), platform) as unknown as ActionReceiptRow[];
    return rows.map(mapReceiptRow);
  }

  /** B922: приложение не дошло до площадки. Закрытую квитанцию не трогает. */
  discardPendingReceipt(candidateId: string, id: string): boolean {
    const removed = this.database
      .prepare(
        "DELETE FROM candidate_action_receipts WHERE candidate_id = ? AND id = ? AND status = 'pending'",
      )
      .run(candidateId, id);
    if (Number(removed.changes) !== 1) return false;
    this.database
      .prepare('DELETE FROM candidate_action_batches WHERE candidate_id = ? AND id = ?')
      .run(candidateId, id);
    return true;
  }

  /** B922: действие с неизвестным исходом точно не состоялось. */
  discardAttemptedReceipt(candidateId: string, id: string): void {
    this.database
      .prepare(
        "DELETE FROM candidate_action_receipts WHERE candidate_id = ? AND id = ? AND status = 'attempted'",
      )
      .run(candidateId, id);
  }

  /** B922: пачка без квитанций осталась от сбоя: по ней ничего не отправлялось. */
  discardEmptyBatch(candidateId: string, id: string): void {
    this.database
      .prepare(
        `DELETE FROM candidate_action_batches WHERE candidate_id = ? AND id = ?
         AND NOT EXISTS (SELECT 1 FROM candidate_action_receipts WHERE batch_id = candidate_action_batches.id)`,
      )
      .run(candidateId, id);
  }

  /** B922: неизвестный исход с этим кодом или «не отправлен» проверки оказался отправленным; `null` — исправлять нечего. */
  confirmAttemptedReceipt(
    candidateId: string,
    id: string,
    failureCode: string,
    executedAt: string,
  ): StoredActionReceipt | null {
    const confirmed = this.database
      .prepare(
        `UPDATE candidate_action_receipts SET status = 'delivered', failure_code = NULL, executed_at = ?
         WHERE candidate_id = ? AND id = ? AND failure_code = ?
           AND (status = 'attempted' OR (status = 'failed' AND failure_code = ?))`,
      )
      .run(executedAt, candidateId, id, failureCode, AUTO_APPLY_CHECKED_NOT_SENT);
    return Number(confirmed.changes) === 1 ? this.getReceipt(candidateId, id) : null;
  }

  /** B922: проверка показала, что неизвестного отклика на площадке нет. */
  rejectAttemptedReceipt(candidateId: string, id: string, failureCode: string): boolean {
    const rejected = this.database
      .prepare(
        `UPDATE candidate_action_receipts SET status = 'failed', failure_code = ?
         WHERE candidate_id = ? AND id = ? AND status = 'attempted'`,
      )
      .run(failureCode, candidateId, id);
    return Number(rejected.changes) === 1;
  }

  updateBatchStatus(batchId: string, status: 'completed' | 'partial_failure' | 'aborted'): void {
    this.database
      .prepare(`UPDATE candidate_action_batches SET status = ? WHERE id = ?`)
      .run(status, batchId);
  }

  private insertReceiptRow(
    id: string,
    input: RecordActionReceiptInput,
    executedAt: string,
    now: string,
  ): void {
    this.database
      .prepare(
        `INSERT INTO candidate_action_receipts (
          id, batch_id, candidate_id, platform, action_kind, status,
          application_id, target_url, confirmation_url, snapshot_hash,
          letter_version, letter_cipher, resume_version, resume_id,
          failure_code, executed_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.batchId,
        input.candidateId,
        input.platform,
        input.actionKind,
        input.status,
        input.applicationId ?? null,
        '',
        null,
        null,
        null,
        null,
        null,
        null,
        input.failureCode ?? null,
        executedAt,
        now,
      );
  }

  recordReceipt(input: RecordActionReceiptInput): StoredActionReceipt {
    const id = input.id ?? randomUUID();
    const now = new Date().toISOString();
    const executedAt = input.executedAt ?? now;

    this.insertReceiptRow(id, input, executedAt, now);

    return {
      id,
      batchId: input.batchId,
      candidateId: input.candidateId,
      platform: input.platform,
      actionKind: input.actionKind,
      status: input.status,
      applicationId: input.applicationId ?? null,
      failureCode: input.failureCode ?? null,
      executedAt,
      createdAt: now,
    };
  }

  listReceipts(candidateId: string, limit = 50, batchId?: string): StoredActionReceipt[] {
    const rows = this.database
      .prepare(
        `SELECT * FROM candidate_action_receipts
         WHERE candidate_id = ? AND (? IS NULL OR batch_id = ?)
         ORDER BY executed_at DESC, id DESC LIMIT ?`,
      )
      .all(candidateId, batchId ?? null, batchId ?? null, limit) as unknown as ActionReceiptRow[];

    return rows.map(mapReceiptRow);
  }

  getReceipt(candidateId: string, receiptId: string): StoredActionReceipt | null {
    const row = this.database
      .prepare(
        `SELECT * FROM candidate_action_receipts
      WHERE candidate_id = ? AND id = ?`,
      )
      .get(candidateId, receiptId) as ActionReceiptRow | undefined;
    return row ? mapReceiptRow(row) : null;
  }
}

function mapReceiptRow(row: ActionReceiptRow): StoredActionReceipt {
  return {
    id: row.id,
    batchId: row.batch_id,
    candidateId: row.candidate_id,
    platform: row.platform,
    actionKind: row.action_kind,
    status: row.status,
    applicationId: row.application_id,
    failureCode: row.failure_code,
    executedAt: row.executed_at,
    createdAt: row.created_at,
  };
}
