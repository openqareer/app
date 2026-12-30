import { describe, expect, it } from 'vitest';
import type { NamedRole } from '../../shared/roleProposals';
import type { StoredMemory } from '../data/candidateStore';
import { factsForNaming, withLeadershipRoles } from './roleReview';

const role = (title: string, evidenceRefs: string[] = ['memory:a']): NamedRole => ({
  title,
  reason: 'опыт',
  evidenceRefs,
});

const titles = (input: {
  named: NamedRole[];
  level?: 'ic' | 'head' | 'vp';
  chosen?: string[];
}): string[] =>
  withLeadershipRoles({
    named: input.named,
    candidateLevel: input.level ?? 'vp',
    chosenTitles: input.chosen ?? [],
    language: 'en',
  }).map((item) => item.title);

describe('B941: уровень названной роли проверяет код', () => {
  it('руководителю по направлению ИИ добавляется руководящая роль', () => {
    expect(titles({ named: [role('AI Consultant')] })).toEqual([
      'AI Consultant',
      'Head of AI / ML',
    ]);
  });

  it.each([['Head of AI'], ['Director of AI']])(
    'не добавляется, когда «%s» уже выбрана',
    (chosen) => {
      expect(titles({ named: [role('AI Consultant')], chosen: [chosen] })).toEqual([
        'AI Consultant',
      ]);
    },
  );

  it('VP of AI в списке не заменяет ступень head', () => {
    expect(titles({ named: [role('AI Consultant'), role('VP of AI')] })).toContain(
      'Head of AI / ML',
    );
  });

  it.each([
    [
      ['HR Director', 'Recruiter'],
      ['Head of AI / ML', 'Head of IT Operations'],
    ],
    [
      ['CFO', 'Financial Controller'],
      ['Head of AI / ML', 'Head of Engineering'],
    ],
  ])('профилю %j чужие направления не добавляются', (named, foreign) => {
    const result = titles({ named: named.map((title) => role(title)) });

    for (const title of foreign) expect(result).not.toContain(title);
  });

  it('специалисту руководящая роль не добавляется', () => {
    expect(titles({ named: [role('AI Consultant')], level: 'ic' })).toEqual(['AI Consultant']);
  });

  it('роль без опоры на факты направления не открывает', () => {
    expect(titles({ named: [role('AI Consultant', [])] })).toEqual(['AI Consultant']);
  });
});

const fact = (id: string, updatedAt: string, status = 'confirmed'): StoredMemory =>
  ({ id, updatedAt, status, statement: id }) as unknown as StoredMemory;

describe('B941: подбор названий читает свежие факты и места работы', () => {
  it('места работы первыми, дальше свежие, поправленные наравне с подтверждёнными', () => {
    const ordered = factsForNaming([
      fact('old', '2026-09-01T00:00:00.000Z'),
      fact('new', '2026-12-01T00:00:00.000Z'),
      fact('fixed', '2026-12-02T00:00:00.000Z', 'corrected'),
      fact('impe-exp-1', '2026-08-01T00:00:00.000Z'),
    ]);

    expect(ordered.map((item) => item.id)).toEqual(['impe-exp-1', 'fixed', 'new', 'old']);
  });
});
