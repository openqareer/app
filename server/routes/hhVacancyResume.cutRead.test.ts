import { describe, expect, it } from 'vitest';
import type { HhResumeContent, HhResumeSnapshot } from '../../shared/hhCandidateSession';
import { fullerContent, mergedContents } from './hhVacancyResume';

const place = (employer: string) => ({ employer, title: 'CTO', period: '2020', text: 'x' });

const content = (employers: string[], placesComplete?: boolean): HhResumeContent => ({
  id: 'r1',
  title: 'CTO',
  text: employers.join(' '),
  sections: {
    title: 'CTO',
    about: '',
    skills: [],
    places: employers.map(place),
    ...(placesComplete === undefined ? {} : { placesComplete }),
  },
});

const saved = (before: HhResumeContent): HhResumeSnapshot => ({
  resumes: [{ id: 'r1', title: 'CTO' }],
  selected: null,
  contents: [before],
  readAt: '2026-12-22T00:00:00.000Z',
});

const listed = new Set(['r1']);
const short = content(['A', 'B', 'C'], false);

describe('B868: hh.ru отдал не все места', () => {
  it.each([
    ['полное прежнее', content(['A', 'B', 'C'], true)],
    ['прежнее длиннее', content(['A', 'B', 'C', 'D'])],
  ])('неполное чтение не заменяет: %s', (_name, before) => {
    expect(mergedContents(saved(before), listed, [short]).contents).toEqual([before]);
    expect(fullerContent(short, before)).toBe(before);
  });

  it('неполное чтение берётся, когда прежнее не лучше', () => {
    const before = content(['A', 'B', 'C']);
    expect(mergedContents(saved(before), listed, [short]).contents).toEqual([short]);
    expect(fullerContent(short, undefined)).toBe(short);
  });

  it('полное чтение заменяет и более длинное прежнее', () => {
    const next = content(['A', 'B'], true);
    expect(mergedContents(saved(content(['A', 'B', 'C'], true)), listed, [next]).contents).toEqual([
      next,
    ]);
  });
});
