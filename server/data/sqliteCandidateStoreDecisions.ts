import type { DatabaseSync } from 'node:sqlite';
import { applyHumanDecisions, textDigest, type KnownFact } from '../domain/resumeDecidedFacts';
import { isImportedMemoryId } from '../domain/resumeImport';
import type { ResumeImportCommit } from './candidateStore';
import type { ConversationController } from './store/conversationController';
import type { SqliteResumeRepository } from './sqliteResumeRepository';

interface DecisionDependencies {
  readonly database: DatabaseSync;
  readonly conversations: ConversationController;
  readonly resumeRepository: SqliteResumeRepository;
}

interface RevisionRow {
  readonly memory_id: string;
  readonly action: string;
  readonly previous_digest: string;
}

/**
 * Запись файла с учётом решений человека: отклонённое не возвращается, подтверждённое и
 * исправленное не меняется и не двоится. Native-источники (hh, LinkedIn) заменяют профиль целиком.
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
): ResumeImportCommit {
  if (input.sourceReceipt) return input;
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
  const decided = applyHumanDecisions(
    { entries: input.evidence.entries, draft: input.draft },
    {
      previous: dependencies.resumeRepository.get(candidateId)?.draft,
      facts,
      rejectedDigests,
      earlierDigests: earlier,
      keepAbsent: Boolean(input.refinement),
    },
  );
  return { ...input, evidence: { ...input.evidence, entries: decided.entries }, draft: decided.draft };
}
