import { describe, expect, it } from 'vitest';
import type { ParsedResume } from '../../../workspace/resumeParserTypes';
import { sectionsOf } from './hhDesktop';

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

  it('без проверки не ставится', () => {
    expect('placesComplete' in sectionsOf(parsed, 'CTO')).toBe(false);
  });
});
