/**
 * B811: «Ищу работу как» считается по местам текущего профиля. Принятый факт
 * места называет роль должностью из записи; факты об опыте, за которыми места
 * в профиле уже нет (прошлое резюме), ролью не становятся.
 */
import type { CampaignMemoryFact } from './campaign';

type StoredFact = Omit<CampaignMemoryFact, 'jobTitle'> & { readonly id: string };

interface Place {
  readonly chronologyMemoryId?: string;
  readonly title?: string;
}

const view = ({ domain, kind, statement, status }: StoredFact): CampaignMemoryFact => ({
  domain,
  kind,
  statement,
  status,
});

export function campaignFacts(
  memory: readonly StoredFact[],
  places: readonly Place[],
): CampaignMemoryFact[] {
  const byId = new Map(memory.map((fact) => [fact.id, fact]));
  const placeFacts = places.flatMap((place) => {
    const fact = byId.get(place.chronologyMemoryId ?? '');
    return fact ? [{ fact, title: place.title?.trim() ?? '' }] : [];
  });
  // Ни одно место не связано с фактом — старый профиль, роли читаем из фактов как есть.
  if (placeFacts.length === 0) return memory.map(view);
  const linked = new Set(placeFacts.map(({ fact }) => fact.id));
  return [
    // Порядок мест резюме: последняя работа первой. Вписанное вручную — тоже место.
    ...placeFacts
      .filter(({ title }) => title)
      .map(({ fact, title }) => ({ ...view(fact), domain: 'role-evidence', jobTitle: title })),
    ...memory.filter((fact) => !linked.has(fact.id) && fact.domain !== 'role-evidence').map(view),
  ];
}
