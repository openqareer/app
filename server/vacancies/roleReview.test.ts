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
  it('места работы первыми, дальше свежие, исправленные не берутся', () => {
    const ordered = factsForNaming([
      fact('old', '2026-09-01T00:00:00.000Z'),
      fact('new', '2026-12-01T00:00:00.000Z'),
      fact('wrong', '2026-12-02T00:00:00.000Z', 'corrected'),
      fact('impe-exp-1', '2026-08-01T00:00:00.000Z'),
    ]);

    expect(ordered.map((item) => item.id)).toEqual(['impe-exp-1', 'new', 'old']);
  });
});
