import { goneWithPlace } from '../domain/profilePackageGone';
import { randomUUID } from 'node:crypto';
import type { ProfilePackageDecision } from '../../shared/profilePackage';
import {
  acceptedContent,
  type AppliedPackage,
  applyPackage,
  packageUndo,
  undoPackage,
  type PackageMemory,
} from '../domain/profilePackageApply';
import type { PackageContent } from '../domain/profilePackage';
import { tracesOfUndonePackage } from '../domain/revertedEdits';
import { EMPTY_RESUME_DRAFT, resumeDraftSchema, type ResumeDraft } from '../domain/resumeDraft';
import { buildResumeStudioProjection } from '../domain/resumeStudio';
import type { MemoryMethodDeps } from './sqliteCandidateStoreMemoryMethods';
import { SqliteManualExperienceFactRepository } from './sqliteManualExperienceFactRepository';
import {
  SqliteProfilePackageRepository,
  type StoredProfilePackage,
} from './sqliteProfilePackageRepository';
import { SqliteProfilePackageRunRepository } from './sqliteProfilePackageRunRepository';
import type { FactTrustState } from './sqliteProfileChangeLogRepository';
import { PROFILE_PACKAGE_COMMAND_PREFIX, PROFILE_PACKAGE_SECTION } from './profilePackageKeys';
import { CandidateStoreConflictError } from './store/errors';

const RAW_ORIGINS = new Set(['candidate', 'consultant']);

function saveDraft(deps: MemoryMethodDeps, candidateId: string, draft: ResumeDraft): void {
  if (!resumeDraftSchema.safeParse(draft).success) throw new CandidateStoreConflictError();
  const { memory } = deps.getSnapshot(candidateId);
  const { evidenceSnapshot } = buildResumeStudioProjection({ ...draft, evidence: memory });
  deps.saveResumeDraft(candidateId, draft, evidenceSnapshot);
}

function setFactStatus(
  deps: MemoryMethodDeps,
  candidateId: string,
  states: readonly { readonly memoryId: string; readonly status: string }[],
): void {
  const write = deps.database.prepare(
    'UPDATE memory SET status = ?, updated_at = ? WHERE candidate_id = ? AND id = ?',
  );
  const now = new Date().toISOString();
  for (const state of states) write.run(state.status, now, candidateId, state.memoryId);
}

const deleted = (memoryIds: readonly string[]) =>
  memoryIds.map((memoryId) => ({ memoryId, status: 'deleted' }));

type SnapshotMemory = ReadonlyMap<
  string,
  ReturnType<MemoryMethodDeps['getSnapshot']>['memory'][number]
>;

/** Новые записи профиля держатся за реплики рассказа и за те, откуда взяты прежние записи. */
function addPackageMemories(
  deps: MemoryMethodDeps,
  candidateId: string,
  memories: readonly PackageMemory[],
  messageIds: readonly string[],
  known: SnapshotMemory,
): void {
  const facts = new SqliteManualExperienceFactRepository(deps.database, deps.sealedText);
  for (const { id, statement, kind, domain, sourceFactIds } of memories) {
    const sources = sourceFactIds.flatMap((factId) => known.get(factId)?.sourceMessageIds ?? []);
    const messages = [...new Set([...messageIds, ...sources])];
    facts.addDerived(candidateId, id, statement, messages, { kind, domain });
  }
}

/**
 * Снимаются записи бесед и строки мест, вместо которых встали новые: письма и консультант опираются
 * только на нынешний профиль. Прежнее состояние — для отмены.
 */
function removeLeftFacts(
  deps: MemoryMethodDeps,
  candidateId: string,
  applied: Pick<AppliedPackage, 'supersededFactIds' | 'replacedFactIds'>,
  known: SnapshotMemory,
): FactTrustState[] {
  const spoken = applied.supersededFactIds.filter((id) =>
    RAW_ORIGINS.has(known.get(id)?.provenance?.kind ?? ''),
  );
  const left = [...new Set([...spoken, ...applied.replacedFactIds.filter((id) => known.has(id))])];
  const states = deps.profileChangeLog.readFactStates(candidateId, left);
  setFactStatus(deps, candidateId, deleted(left));
  return [...states];
}

/** Одна строка «Истории» на весь пакет. */
function recordPackage(
  deps: MemoryMethodDeps,
  candidateId: string,
  packageId: string,
  written: AppliedPackage['written'],
  createdMemoryIds: readonly string[],
): string {
  const id = randomUUID();
  deps.profileChangeLog.record({
    id,
    candidateId,
    actor: 'consultant',
    section: PROFILE_PACKAGE_SECTION,
    itemId: null,
    label: '',
    previous: '',
    applied: JSON.stringify(written),
    commandId: `${PROFILE_PACKAGE_COMMAND_PREFIX}${packageId}`,
    factStates: deps.profileChangeLog.readFactStates(candidateId, createdMemoryIds),
    createdAt: new Date().toISOString(),
  });
  return id;
}

/**
 * Весь пакет одной транзакцией: черновик, новые записи, снятые сырые записи беседы и одна строка
 * «Истории».
 */
function applyStored(
  deps: MemoryMethodDeps,
  packages: SqliteProfilePackageRepository,
  candidateId: string,
  id: string,
  decision: ProfilePackageDecision,
): StoredProfilePackage {
  deps.requireCandidate(candidateId);
  return deps.transaction(() => {
    const stored = packages.get(candidateId, id);
    if (stored?.status === 'applied') return stored;
    // Пакет с одним вопросом вносить нечего: он ждёт ответа.
    if (stored?.status !== 'proposed' || stored.content.lines.length === 0)
      throw new CandidateStoreConflictError();
    const snapshot = deps.getSnapshot(candidateId);
    const before = snapshot.resume?.draft ?? EMPTY_RESUME_DRAFT;
    const memory = new Map(snapshot.memory.map((item) => [item.id, item]));
    const applied = applyPackage({
      draft: before,
      content: stored.content,
      decision,
      statements: new Map(snapshot.memory.map((item) => [item.id, item.statement])),
      newId: () => randomUUID(),
      now: new Date().toISOString(),
    });
    addPackageMemories(
      deps,
      candidateId,
      applied.memories,
      stored.content.messageIds,
      memory,
    );
    const removedFacts = removeLeftFacts(deps, candidateId, applied, memory);
    saveDraft(deps, candidateId, applied.draft);
    const created = applied.memories.map(({ id: memoryId, statement }) => ({ id: memoryId, statement }));
    const createdIds = created.map((item) => item.id);
    const changeId = recordPackage(deps, candidateId, id, applied.written, createdIds);
    packages.update(candidateId, id, 'proposed', {
      status: 'applied',
      // «Вернуть» после отмены повторит то же решение; исключённых строк пакет больше не хранит.
      content: acceptedContent(stored.content, decision),
      applied: {
        changeId,
        // Снимок дополняет размер команды из текста строк: сравнивать можно только снимок со снимком.
        undo: packageUndo(before, deps.getSnapshot(candidateId).resume?.draft ?? applied.draft),
        created,
        removedFacts,
        count: applied.written.length,
      },
    });
    return packages.get(candidateId, id)!;
  });
}

/** Отмена одним действием: профиль, снятые записи беседы и строка «Истории». */
function revertStored(
  deps: MemoryMethodDeps,
  packages: SqliteProfilePackageRepository,
  candidateId: string,
  id: string,
): boolean {
  deps.requireCandidate(candidateId);
  return deps.transaction(() => {
    const stored = packages.get(candidateId, id);
    if (stored?.status !== 'applied' || !stored.applied) return false;
    const { applied } = stored;
    const { resume, memory } = deps.getSnapshot(candidateId);
    const now = new Map(memory.map((item) => [item.id, item.statement]));
    const edited = new Set(
      applied.created
        .filter(({ id: memoryId, statement }) => now.has(memoryId) && now.get(memoryId) !== statement)
        .map((item) => item.id),
    );
    const current = resume?.draft ?? EMPTY_RESUME_DRAFT;
    const undone = undoPackage(current, applied.undo, edited);
    // Место, которое кандидат успел дополнить сам, остаётся, и его даты ещё держатся за запись.
    const linked = new Set(undone.experience.map((entry) => entry.chronologyMemoryId));
    setFactStatus(deps, candidateId, applied.removedFacts);
    const returned = new Set(applied.removedFacts.map((fact) => fact.memoryId));
    for (const fact of goneWithPlace(current, undone, applied.undo, stored.content.lines)) {
      if (returned.has(fact.memoryId))
        deps.profileChangeLog.detachedFacts.detach(candidateId, fact.memoryId, fact.experienceId);
    }
    setFactStatus(
      deps,
      candidateId,
      deleted(
        applied.created
          .map((item) => item.id)
          .filter((memoryId) => !linked.has(memoryId) && !edited.has(memoryId)),
      ),
    );
    saveDraft(deps, candidateId, undone);
    const revertedAt = new Date().toISOString();
    for (const trace of tracesOfUndonePackage(applied.undo.changes, undone)) {
      const mark = { id: randomUUID(), candidateId, actor: 'candidate', label: '', commandId: null } as const;
      deps.profileChangeLog.record({ ...trace, ...mark, createdAt: revertedAt });
    }
    deps.profileChangeLog.markReverted(candidateId, applied.changeId, revertedAt);
    return packages.update(candidateId, id, 'applied', { status: 'reverted', applied: null });
  });
}

export function createProfilePackageMethods(deps: MemoryMethodDeps) {
  const packages = new SqliteProfilePackageRepository(deps.database, deps.sealedText);
  const runs = new SqliteProfilePackageRunRepository(deps.database, deps.transaction);
  /** Готовящийся пакет знает, жива ли его сборка. */
  const claimed = (item: StoredProfilePackage): StoredProfilePackage => {
    const claimedUntil = item.status === 'preparing' ? runs.claimedUntil(item.id) : undefined;
    return claimedUntil ? { ...item, claimedUntil } : item;
  };
  return {
    profilePackages: {
      /** `null` — собирать здесь нечего: пакет уже есть или сервер останавливается. */
      start: (candidateId: string, messageId: string, origin: Pick<PackageContent, 'messageIds' | 'asked' | 'answeredFrom'>) =>
        deps.transaction(() => {
          const id = randomUUID();
          if (!packages.start(candidateId, id, messageId, origin)) return null;
          return runs.begin(candidateId, id) ? id : null;
        }),
      /** Итог сборки: пишет только тот сервер, который её ведёт. */
      settle: (candidateId: string, id: string, next: { status: 'proposed'; content: PackageContent } | { status: 'failed' }) =>
        deps.transaction(() => runs.finish(id) && packages.update(candidateId, id, 'preparing', next)),
      /** В рассказе не нашлось правок: пакета не остаётся. */
      discard: (candidateId: string, id: string) =>
        deps.transaction(() => {
          // Прежний выпуск владения не знает и мог успеть собрать карточку: её не стираем.
          if (runs.finish(id) && packages.get(candidateId, id)?.status === 'preparing')
            packages.remove(candidateId, id);
        }),
      claimAbandoned: runs.claimAbandoned.bind(runs),
      keepAlive: runs.keepAlive.bind(runs),
      leave: runs.leave.bind(runs),
      handOver: runs.handOver.bind(runs),
      get: (candidateId: string, id: string) => {
        const item = packages.get(candidateId, id);
        return item && claimed(item);
      },
      list: (candidateId: string) => packages.list(candidateId).map(claimed),
      update: packages.update.bind(packages),
      remove: packages.remove.bind(packages),
      conversationMessageIds: packages.conversationMessageIds.bind(packages),
      apply: (candidateId: string, id: string, decision: ProfilePackageDecision) =>
        applyStored(deps, packages, candidateId, id, decision),
      revert: (candidateId: string, id: string) => revertStored(deps, packages, candidateId, id),
    },
  };
}

export type ProfilePackageStore = ReturnType<typeof createProfilePackageMethods>['profilePackages'];
