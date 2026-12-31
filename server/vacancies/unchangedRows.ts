/**
 * B901: 72 % строк чтения уже есть в пуле и пишутся заново — около десяти команд на строку,
 * пересведение и проекция. Неизменившейся вакансии достаточно отметки «видели».
 */
import type { DatabaseSync } from 'node:sqlite';
import { isDeepStrictEqual } from 'node:util';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { clusterSeenWriter } from './clusterSeen';
import { poolTextPack, rowPayload } from './poolText';
import { freshnessAnchorMs } from './poolLiveness';
import { keepingNewerDates } from './indexDates';
import { sourceMemberKey } from './vacancyDeduplicator';
import { notClosed } from './closedCards';
import { withStatedFormat } from './hhWorkFormatSwitch';

/**
 * Старше — запись переписывается целиком: дата чтения внутри записи, кластера и его
 * `updated_at` (по нему кластеры чистятся) не должна отставать дольше.
 */
export const REWRITE_AFTER_MS = 7 * 24 * 60 * 60_000;

interface StoredRow {
  readonly payload: string;
  readonly textPack: Uint8Array | null;
  readonly clusterId: string | null;
}

/** Всё, кроме времени чтения: оно новое у каждого чтения. */
function withoutReadingTime(vacancy: UnifiedVacancy): UnifiedVacancy {
  const { observedAt: _observedAt, ...provenance } = vacancy.provenance;
  return { ...vacancy, provenance } as UnifiedVacancy;
}

/** Пустые навыки чтения не отменяют дочитанные из того же описания (`backfillDescriptionSkillsStep`). */
function keepingSkills(previous: UnifiedVacancy, next: UnifiedVacancy): UnifiedVacancy {
  return next.requiredSkills.length > 0
    ? next
    : { ...next, requiredSkills: previous.requiredSkills };
}

export function sameReading(
  previous: UnifiedVacancy,
  next: UnifiedVacancy,
  nowMs: number,
): boolean {
  const readAt = Date.parse(previous.provenance.observedAt);
  if (!(nowMs - readAt < REWRITE_AFTER_MS)) return false;
  const sent = JSON.parse(JSON.stringify(next)) as UnifiedVacancy;
  return isDeepStrictEqual(
    withoutReadingTime(previous),
    withoutReadingTime(keepingSkills(previous, sent)),
  );
}

/** B954: переписывать пришлось бы только из-за формата, названного площадкой. */
function onlyFormatDiffers(previous: UnifiedVacancy, next: UnifiedVacancy, nowMs: number): boolean {
  const format = next.provenance.statedWorkFormat;
  return (
    previous.provenance.statedWorkFormat !== format &&
    sameReading(withStatedFormat(previous, format), next, nowMs)
  );
}

/** `seen` — хватило отметки «видели»; остальное идёт полным путём записи. */
export type UnchangedMark = 'seen' | 'format-only' | 'changed';

/** Отмечает неизменившуюся вакансию виденной. */
export function unchangedRowMarker(database: DatabaseSync) {
  // Только открытая, проиндексированная и уже сведённая: снятая, скрытая и брошенная
  // остановкой без кластера идут полным путём.
  const read = database.prepare(
    `SELECT p.payload AS payload, ${poolTextPack('p')} AS textPack,
            (SELECT k.cluster_id FROM vacancy_cluster_keys k
              WHERE k.kind = 'member' AND k.key = ? AND ${notClosed('k.cluster_id')}
              LIMIT 1) AS clusterId
       FROM vacancy_pool p JOIN vacancy_pool_index i ON i.id = p.id
      WHERE p.id = ? AND p.source_id = ? AND p.expired_at IS NULL AND i.expired = 0`,
  );
  const pool = database.prepare('UPDATE vacancy_pool SET stored_at = ? WHERE id = ?');
  const index = database.prepare(
    `UPDATE vacancy_pool_index SET ${keepingNewerDates('?1', '?2')} WHERE id = ?3`,
  );
  const cluster = clusterSeenWriter(database);
  // Карта сайта берёт карточки, виденные за три дня.
  const card = database.prepare(
    `UPDATE catalog_entries SET last_seen_at = ?1, last_seen_ms = ?2
      WHERE cluster_id = ?3 AND last_seen_ms < ?2`,
  );

  return (sourceId: string, vacancy: UnifiedVacancy, storedAt: string): UnchangedMark => {
    // Пара «площадка:внешний id» — единственный ключ участника, который не делят две записи.
    const member = sourceMemberKey(vacancy.provenance);
    if (!member) return 'changed';
    const row = read.get(member, vacancy.id, sourceId) as unknown as StoredRow | undefined;
    if (!row?.clusterId) return 'changed';
    const seenAt = vacancy.provenance.observedAt;
    const seenMs = Date.parse(seenAt);
    const previous = JSON.parse(rowPayload(row)) as UnifiedVacancy;
    if (!sameReading(previous, vacancy, seenMs)) {
      return onlyFormatDiffers(previous, vacancy, seenMs) ? 'format-only' : 'changed';
    }
    pool.run(storedAt, vacancy.id);
    index.run(seenMs, freshnessAnchorMs(vacancy) ?? null, vacancy.id);
    card.run(seenAt, seenMs, row.clusterId);
    cluster(row.clusterId, vacancy.provenance);
    return 'seen';
  };
}
