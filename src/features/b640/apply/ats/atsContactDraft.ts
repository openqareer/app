import { AUTO_FACTS } from '../../../../../shared/candidateField';
import type { AnswerDraft } from '../model/formModel';
import type { AtsField } from './atsFormTypes';
import { identityFact, identityOf, type IdentityFacts } from './atsIdentity';
import { questionIdOf } from './atsQuestions';

/** Без нажатия кандидата сами подставляются только контакты; на остальное отвечает он. */
export function contactDraft(fields: readonly AtsField[], facts: IdentityFacts): AnswerDraft {
  return Object.fromEntries(
    fields.flatMap((field) => {
      const fact = identityFact(field, fields);
      const value = fact && AUTO_FACTS.has(fact) ? identityOf(field, fields, facts) : undefined;
      return value ? [[questionIdOf(field), value]] : [];
    }),
  );
}
