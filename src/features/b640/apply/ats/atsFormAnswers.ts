import type { FormAnswers } from '../../../../../shared/formAnswers';
import { getCandidateAutomation } from '../../../automation/automationApi';

/** Ответы кандидата из «Настроить»; не прочитались — считаем, что их нет, и спрашиваем. */
export const loadFormAnswers = (): Promise<FormAnswers> =>
  getCandidateAutomation()
    .then(({ settings }) => settings.rules.formAnswers ?? {})
    .catch(() => ({}));
