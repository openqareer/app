import type { AnswerDraft } from '../model/formModel';
import type { AtsField } from './atsFormTypes';
import { identityFact, identityOf, type IdentityFacts } from './atsIdentity';
import { questionIdOf } from './atsQuestions';

/** Без нажатия кандидата сами подставляются только контакты; на остальное отвечает он. */
const CONTACTS: ReadonlySet<ReturnType<typeof identityFact>> = new Set([
  'fullName',
  'firstName',
  'lastName',
  'email',
  'phone',
  'city',
]);

export function contactDraft(fields: readonly AtsField[], facts: IdentityFacts): AnswerDraft {
  return Object.fromEntries(
    fields.flatMap((field) => {
      const value = CONTACTS.has(identityFact(field, fields))
        ? identityOf(field, fields, facts)
        : undefined;
      return value ? [[questionIdOf(field), value]] : [];
    }),
  );
}
