import { redactPdn } from '../../../shared/pdnRedaction';
import type { CoachTurnInput } from '../../domain/coach';
import { isImportedMemoryId } from '../../domain/resumeImport';
import { linkedMemoryIds } from '../../domain/experienceFactRewrite';
import { isProfileRecord } from '../../domain/detachedProfileFacts';
import type { ResumeDraft } from '../../domain/resumeDraft';
import type { StoredMemory } from '../candidateStore';
import type { SqliteDocumentRepository } from '../sqliteDocumentRepository';

/** Imported profiles run to ~50 facts; 40 keeps the block under ~1.5K tokens. */
export const KNOWN_FACTS_LIMIT = 40;

export function buildDocumentKnowledgeContext(
  candidateId: string,
  documentRepository: SqliteDocumentRepository,
): NonNullable<CoachTurnInput['knowledgeContext']>['documents'] {
  return documentRepository
    .list(candidateId)
    .filter(
      (document) =>
        document.parseStatus === 'ready' &&
        (document.kind === 'resume' || document.kind === 'profile_export'),
    )
    .flatMap((document) => {
      const stored = documentRepository.get(candidateId, document.id);
      // Документы, сохранённые до B809, тоже уходят модели без паспорта и реквизитов.
      const excerpt = redactPdn(stored?.extractedText ?? '').text.trim();
      return excerpt
        ? [
            {
              ref: `document:${document.id}`,
              kind: document.kind,
              fileName: document.fileName,
              version: document.version,
              sha256: document.sha256,
              excerpt: excerpt.slice(0, 6_000),
            },
          ]
        : [];
    })
    .slice(0, 2);
}

/**
 * Запись «Место работы», «Образование», «Язык» или «Проект», за которую профиль не держится, — это
 * удалённое место или прежняя редакция: консультант спрашивал про место, которого у кандидата нет.
 */
function currentMemory(
  memory: StoredMemory[],
  draft: ResumeDraft | undefined,
  removedLines: ReadonlySet<string>,
): StoredMemory[] {
  if (!draft) return memory;
  const linked = linkedMemoryIds(draft);
  return memory.filter(
    (item) => linked.has(item.id) || !(isProfileRecord(item) || removedLines.has(item.id)),
  );
}

export function buildKnowledgeContext(
  stored: StoredMemory[],
  candidateId: string,
  documentRepository: SqliteDocumentRepository,
  draft?: ResumeDraft,
  /** Строки мест, которые «История» помнит удалёнными. */
  removedLines: ReadonlySet<string> = new Set(),
): NonNullable<CoachTurnInput['knowledgeContext']> {
  const memory = currentMemory(stored, draft, removedLines);
  const isConfirmed = (item: StoredMemory) =>
    item.status === 'confirmed' || item.status === 'corrected';
  const isImported = (item: StoredMemory) =>
    item.status === 'proposed' &&
    item.kind !== 'open-question' &&
    isImportedMemoryId(item.id);
  const known = [
    ...memory.filter(isConfirmed).slice(-12),
    ...memory.filter(isImported),
  ].slice(0, KNOWN_FACTS_LIMIT);
  const confirmedFacts = known.map((item) => ({
    ref: `memory:${item.id}`,
    kind: item.kind,
    domain: item.domain,
    statement: item.statement.slice(0, 1_000),
    sourceRefs: item.sourceMessageIds.slice(0, 20),
    sensitive: item.sensitive,
    source: isConfirmed(item) ? ('confirmed' as const) : ('imported' as const),
  }));
  const openQuestions = memory
    .filter((item) => item.kind === 'open-question' && item.status === 'proposed')
    .slice(-12)
    .map((item) => ({
      ref: `memory:${item.id}`,
      statement: item.statement,
      sourceRefs: item.sourceMessageIds,
    }));
  return {
    confirmedFacts,
    openQuestions,
    documents: buildDocumentKnowledgeContext(candidateId, documentRepository),
  };
}
