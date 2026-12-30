import { candidateGenderFromName, type CandidateGender } from '../../shared/candidateGender';
import type { ResumeDraft } from './resumeDraft';
import { genderFromOwnWords } from './russianText';

/**
 * B981: род кандидата — как он сам пишет о себе в профиле («руководила»), и только если там не видно,
 * по имени (решение владельца 06.11). Неизвестен — письмо и сообщение пишутся без рода.
 */
export function candidateGenderOf(
  { candidate }: Pick<ResumeDraft, 'candidate'>,
  facts: readonly { readonly statement: string }[],
): CandidateGender | undefined {
  const own = [candidate?.about ?? '', ...facts.map((fact) => fact.statement)];
  return genderFromOwnWords(own) ?? candidateGenderFromName(candidate?.fullName);
}
