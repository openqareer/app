import type { DatabaseSync } from 'node:sqlite';
import { isImportedMemoryId } from '../../domain/resumeImport';
import type { ImportPlatform, RecordedImportSource } from '../../domain/factProvenance';

interface PurgeScope {
  readonly candidateId: string;
  /** The current upload and every platform connection. */
  readonly protectedMessages: ReadonlySet<string>;
  /** Facts the new draft still points at. */
  readonly keptMemoryIds: ReadonlySet<string>;
  /**
   * Sources a file upload does not replace: connected platforms and footprint.
   * An hh or LinkedIn PDF uploaded without a connection is just a past resume.
   * Empty when a platform takes over the whole profile.
   */
  readonly keptPlatforms: ReadonlySet<ImportPlatform>;
}

/**
 * A new resume replaces what earlier **file** imports brought, confirmed or not
 * (B162; CPO 15.12.2026, B811). A fact read from several files goes too. What
 * stays: a corrected or deleted fact (the candidate's decision), a fact the
 * candidate wrote, a fact a platform connection or another source also vouches
 * for, and whatever the new draft still points at.
 */
export function purgeSupersededImportFacts(
  database: DatabaseSync,
  imports: readonly RecordedImportSource[],
  { candidateId, protectedMessages, keptMemoryIds, keptPlatforms }: PurgeScope,
): void {
  const otherSources = new Set(
    imports.filter((source) => keptPlatforms.has(source.platform)).map((source) => source.messageId),
  );
  const logged = new Set(imports.map((source) => source.messageId));
  const rows = database
    .prepare(
      `SELECT id, source_message_ids FROM memory
       WHERE candidate_id = ? AND status IN ('proposed', 'confirmed')`,
    )
    .all(candidateId) as { id: string; source_message_ids: string }[];
  const remove = database.prepare('DELETE FROM memory WHERE candidate_id = ? AND id = ?');
  for (const row of rows) {
    if (!isImportedMemoryId(row.id) || keptMemoryIds.has(row.id)) continue;
    const sources = JSON.parse(row.source_message_ids) as string[];
    if (sources.some((source) => protectedMessages.has(source))) continue;
    if (sources.some((source) => otherSources.has(source))) continue;
    // A single source may predate the source log; several must all be known imports.
    if (sources.length !== 1 && !sources.every((source) => logged.has(source))) continue;
    remove.run(candidateId, row.id);
  }
}
