import { createHash, createHmac, randomBytes } from 'node:crypto';
import { SealedText } from '../data/sealedText';
import { deriveKey } from './derivedHmacKey';
import { generateTotpSecret, matchTotp } from './totp';

const BACKUP_CODES = 8;
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60_000;
const CHALLENGE_MS = 5 * 60_000;
const BACKUP_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export type TwoFactorCheck = 'ok' | 'invalid' | 'locked';
/**
 * Попытки считаются отдельно: на шаге входа (`login`) и в открытой сессии (`session`). Знающий только
 * пароль исчерпает попытки входа, но не запрёт владельцу отключение, новые коды и смену пароля.
 */
export type AttemptScope = 'login' | 'session';
export type ConfirmResult =
  | { readonly status: 'enabled'; readonly backupCodes: readonly string[] }
  | { readonly status: 'invalid' | 'locked' | 'no_setup' };

export interface FactorRow {
  readonly secret_cipher: string | null;
  readonly pending_cipher: string | null;
  readonly enabled_at: string | null;
  readonly last_step: number;
  readonly failed_count: number;
  readonly failed_since: string | null;
  readonly session_failed_count: number;
  readonly session_failed_since: string | null;
}

export interface LoginChallenge {
  readonly userId: string;
  readonly clientDeviceId: string | null;
}

/**
 * Хранение двухфакторной защиты (B859): одна реализация на SQLite, одна на PostgreSQL, один
 * контрактный набор. Каждый метод — одна атомарная операция; одноразовость держат условные записи
 * (`advanceLastStep`, `useBackupCode`, `consumeChallenge` возвращают `false`, если опоздали).
 */
export interface TwoFactorPersistence {
  getFactor(userId: string): Promise<FactorRow | null>;
  upsertPending(userId: string, pendingCipher: string, now: string): Promise<void>;
  /**
   * Подтверждённый секрет, шаг и новые резервные коды — вместе или никак. Включается ровно тот секрет,
   * что проверен кодом (`pendingCipher`); если за это время его заменили или подтвердили, — `false`.
   */
  enableWithBackupCodes(
    userId: string,
    pendingCipher: string,
    step: number,
    now: string,
    codeHashes: readonly string[],
  ): Promise<boolean>;
  countUnusedBackupCodes(userId: string): Promise<number>;
  /** `true`, только если сохранённый шаг был меньше `step`. */
  advanceLastStep(userId: string, step: number, now: string): Promise<boolean>;
  /** `true`, только если такой неиспользованный код был. */
  useBackupCode(userId: string, codeHash: string, now: string): Promise<boolean>;
  /**
   * Атомарно занимает попытку: счётчик растёт одним условным запросом, а если окно паузы ещё идёт и
   * лимит исчерпан — `false`. Параллельные запросы не могут пройти мимо лимита, прочитав одно и то же число.
   */
  reserveAttempt(userId: string, scope: AttemptScope, now: string, windowStart: string, max: number): Promise<boolean>;
  /** Атомарно прибавляет неудачу без проверки лимита (неверный пароль вместо кода). */
  addFailure(userId: string, scope: AttemptScope, now: string, windowStart: string): Promise<void>;
  resetCounter(userId: string, scope: AttemptScope): Promise<void>;
  replaceBackupCodes(userId: string, codeHashes: readonly string[]): Promise<void>;
  deleteFactor(userId: string): Promise<void>;
  dropChallenges(userId: string): Promise<void>;
  createChallenge(
    tokenHash: string,
    userId: string,
    clientDeviceId: string | null,
    expiresAt: string,
    now: string,
  ): Promise<void>;
  readChallenge(tokenHash: string, now: string, maxAttempts: number): Promise<LoginChallenge | null>;
  failChallenge(tokenHash: string): Promise<void>;
  /** `true`, только если вызов был и этот запрос его погасил. */
  consumeChallenge(tokenHash: string): Promise<boolean>;
  close(): Promise<void>;
}

const COUNTERS = {
  login: { count: 'failed_count', since: 'failed_since' },
  session: { count: 'session_failed_count', since: 'session_failed_since' },
} as const;

function backupCode(): string {
  const bytes = randomBytes(10);
  const chars = [...bytes].map((byte) => BACKUP_ALPHABET[byte % BACKUP_ALPHABET.length]);
  return `${chars.slice(0, 5).join('')}-${chars.slice(5).join('')}`;
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** B401: секрет TOTP запечатан, резервные коды — только HMAC, код принимается один раз за шаг. */
export class TwoFactorStore {
  private readonly sealed: SealedText;
  private readonly backupKey: Buffer;

  constructor(
    private readonly storage: TwoFactorPersistence,
    encryptionKey: Buffer,
  ) {
    this.sealed = new SealedText(encryptionKey);
    this.backupKey = deriveKey(encryptionKey, 'two-factor-backup-code');
  }

  close(): Promise<void> {
    return this.storage.close();
  }

  private scope(userId: string): string {
    return `totp:${userId}`;
  }

  private hashBackup(userId: string, code: string): string {
    return createHmac('sha256', this.backupKey).update(`${userId}\0${code.trim().toLowerCase()}`).digest('hex');
  }

  async hasPendingSetup(userId: string): Promise<boolean> {
    return Boolean((await this.storage.getFactor(userId))?.pending_cipher);
  }

  async isEnabled(userId: string): Promise<boolean> {
    return Boolean((await this.storage.getFactor(userId))?.enabled_at);
  }

  async status(userId: string): Promise<{ readonly enabled: boolean; readonly backupCodesLeft: number }> {
    if (!(await this.isEnabled(userId))) return { enabled: false, backupCodesLeft: 0 };
    return { enabled: true, backupCodesLeft: await this.storage.countUnusedBackupCodes(userId) };
  }

  /** Новый секрет ждёт подтверждения кодом; включённая защита не меняется, пока он не подтверждён. */
  async beginSetup(userId: string, now: Date): Promise<string> {
    const secret = generateTotpSecret();
    await this.storage.upsertPending(userId, this.sealed.seal(secret, this.scope(userId)), now.toISOString());
    return secret;
  }

  async confirmSetup(userId: string, code: string, now: Date): Promise<ConfirmResult> {
    const row = await this.storage.getFactor(userId);
    if (!row?.pending_cipher) return { status: 'no_setup' };
    if (!(await this.reserve(userId, now, 'session'))) return { status: 'locked' };
    const secret = this.sealed.open(row.pending_cipher, this.scope(userId));
    const step = matchTotp(secret, code, Math.floor(now.getTime() / 1000));
    if (step === null) return { status: 'invalid' };
    const codes = Array.from({ length: BACKUP_CODES }, backupCode);
    const enabled = await this.storage.enableWithBackupCodes(
      userId,
      row.pending_cipher,
      step,
      now.toISOString(),
      codes.map((code) => this.hashBackup(userId, code)),
    );
    return enabled ? { status: 'enabled', backupCodes: codes } : { status: 'no_setup' };
  }

  /** Код приложения или резервный код. Неверный считается попыткой; после пяти — пауза 15 минут. */
  async verify(userId: string, code: string, now: Date, scope: AttemptScope): Promise<TwoFactorCheck> {
    const row = await this.storage.getFactor(userId);
    if (!row?.enabled_at || !row.secret_cipher) return 'invalid';
    // Попытка занимается до проверки кода: параллельные запросы упираются в предел вместе.
    if (!(await this.reserve(userId, now, scope))) return 'locked';
    if ((await this.acceptTotp(userId, row, code, now)) || (await this.acceptBackup(userId, code, now))) {
      await this.storage.resetCounter(userId, scope);
      return 'ok';
    }
    return 'invalid';
  }

  private async acceptTotp(userId: string, row: FactorRow, code: string, now: Date): Promise<boolean> {
    const secret = this.sealed.open(row.secret_cipher as string, this.scope(userId));
    const step = matchTotp(secret, code, Math.floor(now.getTime() / 1000));
    if (step === null) return false;
    // Шаг записывается условно: код того же или прежнего шага второй раз не пройдёт.
    return this.storage.advanceLastStep(userId, step, now.toISOString());
  }

  private async acceptBackup(userId: string, code: string, now: Date): Promise<boolean> {
    if (!/^[a-z0-9]{5}-[a-z0-9]{5}$/iu.test(code.trim())) return false;
    return this.storage.useBackupCode(userId, this.hashBackup(userId, code), now.toISOString());
  }

  /** Попытки исчерпаны: ни код, ни пароль до конца паузы не принимаются. */
  async isLocked(userId: string, now: Date, scope: AttemptScope): Promise<boolean> {
    const row = await this.storage.getFactor(userId);
    return row ? this.locked(row, now, scope) : false;
  }

  /** Неверный пароль вместо кода — такая же попытка. Без строки защиты считать нечего: вызывающий проверяет её раньше. */
  async noteFailure(userId: string, now: Date, scope: AttemptScope): Promise<void> {
    await this.storage.addFailure(userId, scope, now.toISOString(), this.windowStart(now));
  }

  private windowStart(now: Date): string {
    return new Date(now.getTime() - LOCK_MS).toISOString();
  }

  private reserve(userId: string, now: Date, scope: AttemptScope): Promise<boolean> {
    return this.storage.reserveAttempt(userId, scope, now.toISOString(), this.windowStart(now), MAX_FAILURES);
  }

  private locked(row: FactorRow, now: Date, scope: AttemptScope): boolean {
    const { count, since } = COUNTERS[scope];
    const started = row[since];
    if (row[count] < MAX_FAILURES || !started) return false;
    return now.getTime() - Date.parse(started) < LOCK_MS;
  }

  /** Пароль сменён или сброшен: начатые входы по старому паролю больше не завершить. */
  dropChallenges(userId: string): Promise<void> {
    return this.storage.dropChallenges(userId);
  }

  /** Восемь новых кодов; прежние перестают действовать. Показываются один раз — здесь. */
  async regenerateBackupCodes(userId: string): Promise<string[]> {
    const codes = Array.from({ length: BACKUP_CODES }, backupCode);
    await this.storage.replaceBackupCodes(
      userId,
      codes.map((code) => this.hashBackup(userId, code)),
    );
    return codes;
  }

  disable(userId: string): Promise<void> {
    return this.storage.deleteFactor(userId);
  }

  /** Вход прошёл по паролю — до сессии нужен код; вызов живёт 5 минут. */
  async createChallenge(userId: string, clientDeviceId: string | null, now: Date): Promise<string> {
    const token = `oq2_${randomBytes(32).toString('base64url')}`;
    await this.storage.createChallenge(
      hashToken(token),
      userId,
      clientDeviceId,
      new Date(now.getTime() + CHALLENGE_MS).toISOString(),
      now.toISOString(),
    );
    return token;
  }

  async readChallenge(token: string, now: Date): Promise<LoginChallenge | null> {
    if (!/^oq2_[A-Za-z0-9_-]{40,}$/u.test(token)) return null;
    return this.storage.readChallenge(hashToken(token), now.toISOString(), MAX_FAILURES);
  }

  failChallenge(token: string): Promise<void> {
    return this.storage.failChallenge(hashToken(token));
  }

  /** `false`, если вызов уже погашен другим запросом: сессию по нему второй раз не выдают. */
  consumeChallenge(token: string): Promise<boolean> {
    return this.storage.consumeChallenge(hashToken(token));
  }
}
