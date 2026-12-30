import { describe, expect, it } from 'vitest';
import { LEVEL_RANK } from '../levelMatcher';
import { careerRoleKey, sameCareerRole } from '../careerRoleKey';
import { rulesParse } from './rulesParse';

describe('B941: «Senior/Sr. Director» — ступень, а не функция', () => {
  it.each([
    ['Sr. Director of Infrastructure', 'it-ops', 'VP of IT Operations'],
    ['Senior Director, AI Engineering', 'ai-ml', 'VP of AI'],
    ['Sr. Director, AI Strategy and Growth', 'ai-ml', 'VP of AI'],
    ['Senior Director, Regional Operations', 'ops', 'Chief Operating Officer'],
  ])('%s — функция %s', (title, fn, role) => {
    expect(rulesParse(title).functions[0]).toBe(fn);
    expect(sameCareerRole(title, role)).toBe(true);
  });

  it.each([
    'Senior Director',
    'Sr. Director',
    'Sr. Dir Information Technology',
    'Senior Managing Director',
  ])('%s — уровень директора', (title) => {
    expect(rulesParse(title).levelRank).toBeGreaterThanOrEqual(LEVEL_RANK.head);
  });

  it('без другой функции остаётся общим руководством', () => {
    expect(rulesParse('Senior Director').functions).toEqual(['exec-general']);
  });

  it.each(['Senior Manager', 'Senior Product Manager', 'Senior Developer'])(
    '%s — не директор',
    (title) => {
      expect(rulesParse(title).levelRank).toBeLessThan(LEVEL_RANK.head);
    },
  );

  it('Sr. и Sr без точки дают один ключ роли', () => {
    expect(careerRoleKey('Sr. Director of Infrastructure')).toBe(
      careerRoleKey('Sr Director of Infrastructure'),
    );
  });
});
