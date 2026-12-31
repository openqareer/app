import type { FormAnswers } from '../../../../../shared/formAnswers';
import { getCandidateAutomation } from '../../../automation/automationApi';

/** Ответы кандидата из «Настроить»; `null` — не прочитались. */
export const loadFormAnswers = (): Promise<FormAnswers | null> =>
  getCandidateAutomation()
    .then(({ settings }) => settings.rules.formAnswers ?? {})
    .catch(() => null);
