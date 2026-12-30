import type { DatabaseSync } from 'node:sqlite';
import type { AutoApplyPlatform } from '../../shared/autoApply';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { linkedinJobId } from '../../shared/linkedinJobId';

/** B922: неясный отклик проверяют не больше трёх раз; дальше его проверяет кандидат. */
export const AUTO_CHECK_TRIES = 3;
/** Проверки, в том числе разных вакансий, идут не чаще. */
export const AUTO_CHECK_GAP_MS = 5 * 60_000;
/** Через сколько после прошлой проверки следующая. */
const WAITS_MS = [2 * 3_600_000, 8 * 3_600_000] as const;
/** Приложение взяло проверку и не ответило. */
const LOST_MS = 15 * 60_000;
/** Приложение давно не открывали: кандидат видит неясный отклик, не дожидаясь проверки. */
const SHOW_AFTER_MS = 24 * 3_600_000;

type CheckState = 'open' | 'unknown' | 'not_sent' | 'sent';

interface CheckRow {
  readonly item_id: string;
  readonly platform: AutoApplyPlatform;
  readonly posting_id: string | null;
  readonly state: CheckState;
  readonly tries: number;
  readonly last_at: string | null;
}

export interface StoredCheck {
  readonly itemId: string;
  readonly platform: AutoApplyPlatform;
  readonly postingId: string;
  readonly checkId: string;
}

const iso = (now: Date, shiftMs = 0): string => new Date(now.getTime() + shiftMs).toISOString();

/** Номер, по которому площадка потом покажет отклик; у форм работодателей такого места нет. */
function postingOf(platform: AutoApplyPlatform, url: string): string | null {
  if (platform === 'hh') return hhVacancyIdFromUrl(url);
  return platform === 'linkedin' ? linkedinJobId(url) : null;
}

/** Отклики с неизвестным исходом и их проверки. Отправить что-либо отсюда нельзя. */
export class AutoApplyChecks {
  constructor(private readonly database: DatabaseSync) {}

  open(candidateId: string, itemId: string, platform: AutoApplyPlatform, url: string, now: Date): void {
    const posting = postingOf(platform, url);
    this.database
      .prepare(
        `INSERT INTO candidate_send_checks
           (candidate_id, item_id, platform, posting_id, state, tries, next_at, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?) ON CONFLICT(candidate_id, item_id) DO NOTHING`,
      )
      .run(candidateId, itemId, platform, posting, posting ? 'open' : 'unknown', iso(now, AUTO_CHECK_GAP_MS), iso(now));
  }

  /** Попытка считается при выдаче: пропавшее приложение лишних проверок не даёт. */
  claim(candidateId: string, platforms: readonly AutoApplyPlatform[], now: Date): StoredCheck | null {
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const row = this.due(candidateId, platforms, now);
      if (row) {
        this.database
          .prepare(
            `UPDATE candidate_send_checks SET tries = tries + 1, last_at = ?, next_at = ?
             WHERE candidate_id = ? AND item_id = ?`,
          )
          .run(iso(now), iso(now, WAITS_MS[row.tries] ?? 0), candidateId, row.item_id);
      }
      this.database.exec('COMMIT');
      return row && { itemId: row.item_id, platform: row.platform, postingId: row.posting_id!, checkId: iso(now) };
    } catch (error) {
      if (this.database.isTransaction) this.database.exec('ROLLBACK');
      throw error;
    }
  }

  private due(candidateId: string, platforms: readonly AutoApplyPlatform[], now: Date): CheckRow | null {
    const recent = this.database
      .prepare('SELECT 1 FROM candidate_send_checks WHERE candidate_id = ? AND last_at > ?')
      .get(candidateId, iso(now, -AUTO_CHECK_GAP_MS));
    if (recent) return null;
    const rows = this.database
      .prepare(
        `SELECT * FROM candidate_send_checks
         WHERE candidate_id = ? AND state = 'open' AND tries < ? AND next_at <= ? ORDER BY next_at, item_id`,
      )
      .all(candidateId, AUTO_CHECK_TRIES, iso(now)) as unknown as CheckRow[];
    return rows.find(({ platform }) => platforms.includes(platform)) ?? null;
  }

  /** Площадка этой проверки; `null` — она закрыта, чужая или выдана заново. */
  given(candidateId: string, itemId: string, checkId: string): AutoApplyPlatform | null {
    const row = this.database
      .prepare(
        `SELECT * FROM candidate_send_checks
         WHERE candidate_id = ? AND item_id = ? AND last_at = ? AND state = 'open'`,
      )
      .get(candidateId, itemId, checkId) as unknown as CheckRow | undefined;
    return row?.platform ?? null;
  }

  /** Окно было занято: площадку не открывали, попытка возвращается один раз: номер проверки уже не тот. */
  giveBack(candidateId: string, itemId: string, now: Date): void {
    this.database
      .prepare(
        `UPDATE candidate_send_checks SET tries = tries - 1, last_at = ?, next_at = ?
         WHERE candidate_id = ? AND item_id = ? AND state = 'open' AND tries > 0`,
      )
      .run(iso(now), iso(now, AUTO_CHECK_GAP_MS), candidateId, itemId);
  }

  /** Проверка ничего не показала; после третьей исход остаётся неизвестным. */
  leave(candidateId: string, itemId: string): void {
    this.database
      .prepare(
        `UPDATE candidate_send_checks SET state = 'unknown'
         WHERE candidate_id = ? AND item_id = ? AND state = 'open' AND tries >= ?`,
      )
      .run(candidateId, itemId, AUTO_CHECK_TRIES);
  }

  /** Исход узнан: кандидат видит его, даже если прежнее «не подтверждён» уже скрыл. */
  close(candidateId: string, itemId: string, state: 'sent' | 'not_sent'): void {
    this.database
      .prepare('UPDATE candidate_send_checks SET state = ?, seen_at = NULL WHERE candidate_id = ? AND item_id = ?')
      .run(state, candidateId, itemId);
  }

  markSeen(candidateId: string, itemId: string, now: Date): void {
    this.database
      .prepare('UPDATE candidate_send_checks SET seen_at = ? WHERE candidate_id = ? AND item_id = ?')
      .run(iso(now), candidateId, itemId);
  }

  /** Что кандидату пора увидеть: исход неизвестен и проверять больше нечем или отклик не отправлен. */
  unresolved(candidateId: string, now: Date): readonly { readonly itemId: string; readonly isNotSent: boolean }[] {
    const rows = this.database
      .prepare(
        `SELECT * FROM candidate_send_checks WHERE candidate_id = ? AND seen_at IS NULL AND (
           state IN ('unknown', 'not_sent')
           OR (state = 'open' AND ((tries >= ? AND last_at <= ?) OR created_at <= ?)))
         ORDER BY created_at, item_id`,
      )
      .all(candidateId, AUTO_CHECK_TRIES, iso(now, -LOST_MS), iso(now, -SHOW_AFTER_MS)) as unknown as CheckRow[];
    return rows.map(({ item_id, state }) => ({ itemId: item_id, isNotSent: state === 'not_sent' }));
  }
}
