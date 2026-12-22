import { extractSkillsFromText } from '../connectors/telegramChannelParser';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

const DESCRIPTION_SNIPPET_CHARS = 500;

/**
 * Список отдаёт запись снова без текста: дочитанный текст остаётся. Без
 * дочитанного текста описание пустое — прежняя склейка «название — город»
 * описанием не была.
 */
export function mergeWorkdaySnapshot(
  existing: UnifiedVacancy,
  incoming: UnifiedVacancy,
): UnifiedVacancy {
  if (incoming.fullDescription?.trim() || !existing.fullDescription?.trim()) return incoming;
  return {
    ...incoming,
    description: existing.description,
    fullDescription: existing.fullDescription,
    requiredSkills: incoming.requiredSkills.length
      ? incoming.requiredSkills
      : [...existing.requiredSkills],
  };
}

function snippetOf(fullText: string): string {
  const flat = fullText.replace(/\s+/g, ' ').trim();
  if (flat.length <= DESCRIPTION_SNIPPET_CHARS) return flat;
  const cut = flat.slice(0, DESCRIPTION_SNIPPET_CHARS - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export function withWorkdayText(vacancy: UnifiedVacancy, fullText: string): UnifiedVacancy {
  return {
    ...vacancy,
    description: snippetOf(fullText),
    fullDescription: fullText,
    requiredSkills: vacancy.requiredSkills.length
      ? vacancy.requiredSkills
      : extractSkillsFromText(fullText),
  };
}
