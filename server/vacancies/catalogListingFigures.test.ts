import { describe, expect, it } from 'vitest';
import { figuresBlock } from './catalogListingFigures';
import type { SectionFacts } from './catalogSectionFacts';

/** B954: доли форматов по малой части раздела не показываются. */
const block = (sample: number, open: number): string => {
  const facts: SectionFacts = {
    companies: [{ name: 'Сбер', count: 3 }],
    formats: { remote: sample, hybrid: 0, office: 0, sample },
    median: null,
    open,
    computedOn: '2026-12-27',
  };
  return figuresBlock(
    { figures: facts },
    { placeGen: 'Москвы' } as Parameters<typeof figuresBlock>[1],
    '/vacancies/moscow',
    null,
  );
};

describe('блок «Как работают»', () => {
  it('скрыт, когда формат известен меньше чем у 80 % раздела', () => {
    expect(block(13_888, 88_587)).not.toContain('Как работают');
    expect(block(799, 1000)).not.toContain('Как работают');
  });

  it('показан от 80 %', () => {
    expect(block(800, 1000)).toContain('Как работают');
  });
});
