import { t } from '../../shared/i18n/t';
import type { CandidateStore } from '../data/candidateStore';

/**
 * B868: страница площадки прочитана не вся. Импорт заменяет профиль прочитанным, поэтому в
 * заполненный профиль такое чтение не пишется вовсе; в пустом терять нечего.
 */
export function partialReadRefusal(
  candidateStore: CandidateStore,
  candidateId: string,
  partialRead: boolean | undefined,
) {
  if (!partialRead || !candidateStore.getSnapshot(candidateId).resume) return undefined;
  return {
    code: 'resume_read_incomplete',
    message: t('Резюме прочиталось не полностью, профиль не менялся. Повторите.'),
  };
}
