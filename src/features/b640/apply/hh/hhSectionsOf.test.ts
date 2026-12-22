import { describe, expect, it } from 'vitest';
import type { ParsedResume } from '../../../workspace/resumeParserTypes';
import { sectionsOf } from './hhDesktop';
import { HH_SECTION_PLACES_MAX } from '../../../../../shared/hhCandidateSession';

const parsed: ParsedResume = {
  contact: {},
  experience: [],
  skills: [],
  rawText: 'x',
} as unknown as ParsedResume;

describe('B868: отметка «все ли места прочитаны»', () => {
  it.each([true, false])('переходит в разделы: %s', (experienceComplete) => {
    const sections = sectionsOf({ ...parsed, experienceComplete }, 'CTO');
    expect(sections.placesComplete).toBe(experienceComplete);
  });

  it('мест больше, чем уходит на сервер, — чтение неполное', () => {
    const place = { title: 'T', employer: 'E', responsibilities: [], achievements: [] };
    const experience = Array.from({ length: HH_SECTION_PLACES_MAX + 1 }, () => ({ ...place }));
    const sections = sectionsOf(
      { ...parsed, experience, experienceComplete: true } as unknown as ParsedResume,
      'CTO',
    );
    expect(sections.placesComplete).toBe(false);
  });

  it('без проверки не ставится', () => {
    expect('placesComplete' in sectionsOf(parsed, 'CTO')).toBe(false);
  });
});
