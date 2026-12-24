import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';
import { candidateEditsOf, samePlace } from '../domain/candidateProfileEdits';
import { keepCandidateEdits } from '../domain/keepCandidateEdits';
import { applyHumanDecisions, textDigest, type ImportPlanPart, type KnownFact } from '../domain/resumeDecidedFacts';
import type { ResumeDraft } from '../domain/resumeDraft';
import { isImportedMemoryId } from '../domain/resumeImport';
import type { ResumeImportCommit } from './candidateStore';
import type { ConversationController } from './store/conversationController';
import type { SqliteProfileChangeLogRepository } from './sqliteProfileChangeLogRepository';
import type { SqliteResumeRepository } from './sqliteResumeRepository';

interface DecisionDependencies {
  readonly database: DatabaseSync;
  readonly conversations: ConversationController;
  readonly resumeRepository: SqliteResumeRepository;
  readonly profileChangeLog: SqliteProfileChangeLogRepository;
}

type MemoryValues = Record<string, SQLOutputValue>;

interface RevisionRow {
  readonly memory_id: string;
  readonly action: string;
  readonly previous_digest: string;
}

interface HumanDecisions {
  readonly facts: ReadonlyMap<string, KnownFact>;
  readonly rejectedDigests: Set<string>;
  readonly earlier: ReadonlyMap<string, ReadonlySet<string>>;
}

/** Живые факты и то, что человек отклонил или переписал. */
function decisionsOf(dependencies: DecisionDependencies, candidateId: string): HumanDecisions {
  const facts = new Map<string, KnownFact>();
  for (const memory of dependencies.conversations.snapshotParts(candidateId).memory) {
    if (memory.kind === 'fact') {
      facts.set(memory.id, { domain: memory.domain, statement: memory.statement, status: memory.status });
    }
  }
  const rejectedDigests = new Set<string>();
  const earlier = new Map<string, Set<string>>();
  const revisions = dependencies.database
    .prepare('SELECT memory_id, action, previous_digest FROM memory_revisions WHERE candidate_id = ?')
    .all(candidateId) as unknown as RevisionRow[];
  for (const revision of revisions) {
    if (revision.action === 'delete' && isImportedMemoryId(revision.memory_id)) {
      rejectedDigests.add(revision.previous_digest);
    }
    if (revision.action === 'correct') {
      earlier.set(revision.memory_id, new Set([...(earlier.get(revision.memory_id) ?? []), revision.previous_digest]));
    }
  }
  for (const fact of facts.values()) rejectedDigests.delete(textDigest(fact.statement));
  return { facts, rejectedDigests, earlier };
}

/**
 * Запись импорта с учётом решений человека: отклонённое не возвращается, исправленное не меняется
 * и не двоится (B949: это верно и для hh, и для LinkedIn). Просто подтверждённое бережёт только
 * запись файла: площадка обновляет то, чего кандидат не правил.
 *
 * Отклонение — решение человека по факту, который пришёл из файла резюме (id вида `imp…-…`).
 * Откат проверки навыков, отмена переписывания, смена имени работодателя и находки сети тоже
 * пишут `delete`, но по своим фактам с другими id: они записи из файла не блокируют. Отклонённым
 * не считается и текст, который в профиле снова есть действующим фактом (вернули вручную).
 */
export function withHumanDecisions(
  dependencies: DecisionDependencies,
  candidateId: string,
  input: ResumeImportCommit,
  replacing = false,
): ResumeImportCommit {
  const { facts, rejectedDigests, earlier } = decisionsOf(dependencies, candidateId);
  const previous = dependencies.resumeRepository.get(candidateId)?.draft;
  const fromPlatform = Boolean(input.sourceReceipt);
  if (fromPlatform) {
    for (const digest of heldPlaceDigests(input, previous)) rejectedDigests.delete(digest);
  }
  const decided = applyHumanDecisions(
    { entries: input.evidence.entries, draft: input.draft },
    {
      previous: fromPlatform ? undefined : previous,
      facts,
      rejectedDigests,
      earlierDigests: earlier,
      keepAbsent: Boolean(input.refinement),
    },
  );
  const kept = keptEdits(decided);
  return { ...input, evidence: { ...input.evidence, entries: kept.entries }, draft: kept.draft };

  function keptEdits(plan: ImportPlanPart): ImportPlanPart {
    if (!previous || input.writtenByCandidate) return plan;
    const { edits, statements } = dependencies.profileChangeLog.editHistory(candidateId);
    return keepCandidateEdits(plan, {
      previous,
      edits: candidateEditsOf(edits),
      facts,
      statements,
      earlierDigests: earlier,
      // Новый файл и замена источника убирают прежние места (B811), но не вписанные кандидатом.
      keepAbsent: fromPlatform && !replacing ? 'edited' : 'created',
    });
  }
}

/** Место, которое стоит в профиле, не уходит из него вместе с одной удалённой записью о должности. */
function heldPlaceDigests(input: ResumeImportCommit, previous: ResumeDraft | undefined): string[] {
  const statements = new Map(input.evidence.entries.map((entry) => [entry.memoryId, entry.statement]));
  return input.draft.experience
    .filter((place) =>
      previous?.experience.some((old) => samePlace(place, old)),
    )
    .map((place) => textDigest(statements.get(place.chronologyMemoryId) ?? ''));
}

/**
 * Импорт стирает нетронутые факты прежнего источника. Строки, которые кандидат убрал из места,
 * остаются снятыми фактами: по их тексту источник узнаётся и не возвращает их.
 */
export function keepingRemovedLines<T>(
  dependencies: DecisionDependencies,
  candidateId: string,
  write: () => T,
): T {
  const { edits } = dependencies.profileChangeLog.editHistory(candidateId);
  const places = candidateEditsOf(edits).items.get('experience')?.values() ?? [];
  const read = dependencies.database.prepare('SELECT * FROM memory WHERE candidate_id = ? AND id = ?');
  const rowOf = (id: string) => read.get(candidateId, id) as MemoryValues | undefined;
  const removed = [...new Set([...places].flatMap((place) => [...place.removedLines]))]
    .map(rowOf)
    .filter((row) => row !== undefined);
  const result = write();
  for (const row of removed.filter((item) => !rowOf(String(item.id)))) {
    const kept: MemoryValues = { ...row, status: 'deleted' };
    const columns = Object.keys(kept);
    dependencies.database
      .prepare(`INSERT INTO memory (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
      .run(...Object.values(kept));
  }
  return result;
}
