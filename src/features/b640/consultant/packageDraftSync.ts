import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProfilePackageView } from '../../../../shared/profilePackage';
import { CoachApiError } from '../../coach/apiClient';
import { savePackageDraft } from './consultantApi';
import { draftOf, withDraft, type PackageDecisions, type PackageDraft } from './packageModel';

const RETRY_MS = 1_000;
/** Дольше лента сохранения не ждёт: на экране решения и так верные. */
const WAIT_MS = 2_000;
const NONE: PackageDecisions = new Map();

/** Очередь общая для страницы: сохранение доходит и после ухода с карточки. */
const waiting = new Map<string, PackageDraft>();
const running = new Map<string, Promise<void>>();
/** Не дошли из-за связи: уйдут со следующим чтением ленты или изменением. */
const unsaved = new Set<string>();

/** Обрыв связи повторяем один раз. Отказ сервера не повторяем: пакет уже решён или вошёл в новый. */
async function send(id: string, draft: PackageDraft): Promise<void> {
  try {
    await savePackageDraft(id, draft);
  } catch (error) {
    if (error instanceof CoachApiError && !error.retryable) return;
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    // За это время кандидат мог решить иначе: уйдёт новое.
    if (!waiting.has(id)) await savePackageDraft(id, draft).catch(() => unsaved.add(id));
  }
}

async function drain(id: string): Promise<void> {
  for (let next = waiting.get(id); next; next = waiting.get(id)) {
    waiting.delete(id);
    await send(id, next);
  }
  running.delete(id);
}

/** Пока один запрос в пути, следующий ждёт, и уходит только последний выбор. */
function saveDraft(id: string, draft: PackageDraft): void {
  waiting.set(id, draft);
  unsaved.delete(id);
  if (!running.has(id)) running.set(id, drain(id));
}

/** Всё, что решено на экране, дошло до сервера: лента, прочитанная после этого, решения знает. */
export async function draftsSaved(): Promise<void> {
  if (running.size === 0) return;
  const limit = new Promise((resolve) => setTimeout(resolve, WAIT_MS));
  await Promise.race([Promise.all(running.values()), limit]);
}

const keyOf = ({ excluded, edits }: PackageDraft): string =>
  JSON.stringify([[...excluded].sort(), [...edits].sort(([a], [b]) => a.localeCompare(b))]);

export interface PackageDecisionState {
  readonly decisions: PackageDecisions;
  readonly change: (pack: ProfilePackageView, draft: PackageDraft) => void;
}

/**
 * Решения по карточкам разговора. Живут дольше карточки: новый рассказ собирает её заново вместе с
 * прежней. Каждое изменение сохраняется, поэтому они переживают и перезагрузку.
 */
export function usePackageDecisions(packages: readonly ProfilePackageView[]): PackageDecisionState {
  const [decisions, setDecisions] = useState<PackageDecisions>(NONE);
  const sent = useRef<ReadonlyMap<string, string>>(new Map());
  useEffect(() => {
    for (const pack of packages) {
      if (pack.status !== 'proposed') continue;
      const draft = draftOf(pack, decisions);
      const known = sent.current.get(pack.id) ?? keyOf(draftOf(pack, NONE));
      if (keyOf(draft) === known && !unsaved.has(pack.id)) continue;
      sent.current = new Map(sent.current).set(pack.id, keyOf(draft));
      saveDraft(pack.id, draft);
    }
  }, [packages, decisions]);
  const change = useCallback(
    (pack: ProfilePackageView, draft: PackageDraft) =>
      setDecisions((current) => withDraft(pack, draft, current)),
    [],
  );
  return { decisions, change };
}
