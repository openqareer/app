import { labelFact, NOT_CANDIDATE, tidyLabel } from '../../../../../shared/candidateField';
import type { AtsField } from './atsFormTypes';
import { historyOf, type HistoryFacts } from './atsHistory';

/** B787: поля о самом кандидате. Узнаются по разметке формы, затем по фиксированным подписям. */
export interface IdentityFacts extends HistoryFacts {
  readonly fullName?: string;
  readonly firstName?: string;
  readonly lastName?: string;
  readonly email?: string;
  readonly phone?: string;
  readonly linkedin?: string;
  readonly location?: string;
  readonly city?: string;
  readonly country?: string;
  readonly website?: string;
}
type Fact = Exclude<keyof IdentityFacts, keyof HistoryFacts>;

/** Разметка формы: не зависит от языка подписи. */
const AUTOCOMPLETE: Readonly<Record<string, Fact>> = {
  'given-name': 'firstName',
  'family-name': 'lastName',
  name: 'fullName',
  email: 'email',
  tel: 'phone',
  'tel-national': 'phone',
  'address-level2': 'city',
  'country-name': 'country',
};

/** О чём поле: `null` — это не данные кандидата. */
export function identityFact(field: AtsField, fields: readonly AtsField[]): Fact | null {
  if (NOT_CANDIDATE.test(tidyLabel(field.label))) return null;
  const hint = field.autocomplete?.trim().toLowerCase().split(/\s+/u).at(-1) ?? '';
  if (Object.hasOwn(AUTOCOMPLETE, hint)) return AUTOCOMPLETE[hint]!;
  if (field.kind === 'email') return 'email';
  if (field.kind === 'tel') return 'phone';
  return labelFact(
    field.label,
    fields.map((other) => other.label),
  );
}

/** Значение из профиля; у списка — только его собственный вариант. */
export function identityOf(
  field: AtsField,
  fields: readonly AtsField[],
  facts: IdentityFacts,
): string | undefined {
  const past = historyOf(field, facts);
  if (past !== null) return past;
  const fact = identityFact(field, fields);
  const value = fact ? facts[fact]?.trim() : undefined;
  if (!value || field.options.length === 0) return value || undefined;
  return field.options.find((option) => option.label.trim().toLowerCase() === value.toLowerCase())
    ?.label;
}
