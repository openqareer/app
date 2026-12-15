import type { DatabaseSync } from 'node:sqlite';
import { applyHumanDecisions, type KnownFact } from '../domain/resumeDecidedFacts';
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
    if (revision.action === 'delete') rejectedDigests.add(revision.previous_digest);
    if (revision.action === 'correct') {
      earlier.set(revision.memory_id, new Set([...(earlier.get(revision.memory_id) ?? []), revision.previous_digest]));
    }
  }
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
