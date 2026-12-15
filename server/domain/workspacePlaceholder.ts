import type { CandidateStore } from '../data/candidateStore';
import type { CandidateWorkspaceState } from './candidateWorkspace';

type WorkspaceReader = Pick<CandidateStore, 'getCandidateWorkspace'>;

/**
 * B863: у человека, не прошедшего мастер знакомства, записи рабочего пространства нет, а выбор роли,
 * сортировка и отметки «Сегодня» живут в ней. Сервер заводит заготовку: поля мастера пустые,
 * `urgency` и `resumeSource` — только затычки под обязательную схему. Ответом человека они не
 * считаются: заготовку не видят ни клиент, ни выгрузка (`answeredWorkspace`), и мастер, пройденный
 * позже, заменяет её своими ответами.
 */
export function placeholderWorkspace(): CandidateWorkspaceState {
  return {
    placeholder: true,
    resumeText: '',
    resumeSource: 'text',
    targetDirection: '',
    regions: [],
    currentSituation: '',
    constraints: '',
    urgency: 'exploring',
  };
}

/** Запись для изменения: сохранённая либо заготовка, которую запишет само изменение. */
export function workspaceForWrite(
  store: WorkspaceReader,
  candidateId: string,
): CandidateWorkspaceState {
  return store.getCandidateWorkspace(candidateId) ?? placeholderWorkspace();
}

/** Запись с ответами мастера: заготовка — это «мастер не пройден», то есть записи нет. */
export function answeredWorkspace(
  workspace: CandidateWorkspaceState | null,
): CandidateWorkspaceState | null {
  return workspace?.placeholder ? null : workspace;
}
