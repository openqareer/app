import { describe, expect, it } from 'vitest';
import { evaluateSemanticRole } from './vacancyMatcher';

const OWN = ['ai-ml', 'ops', 'product', 'eng-mgmt', 'exec-general'] as const;
const role = (title: string) => evaluateSemanticRole(OWN, undefined, title).roleMatch;

describe('B941: «Growth» после функции кандидата её не перекрывает', () => {
  it.each([
    'Sr. Director, AI Strategy and Growth',
    'Senior Director, US Operations and Growth',
    'Strategic VP of Operations & Growth',
    'VP, Product Management (Platform & Growth)',
  ])('%s — подходит', (title) => {
    expect(role(title)).not.toBe('none');
  });

  it.each([
    'Head of Growth',
    'Consumer AI Co-Founder / Head of Growth',
    'Growth Marketing Director',
    'VP of Growth Operations',
    'Senior Growth Product Manager',
    'VP, Digital Experience & Growth',
    'Director of Marketing Operations and Growth',
    'VP Operations, Growth Marketing',
  ])('%s — не подходит', (title) => {
    expect(role(title)).toBe('none');
  });

  it('с маркетингом среди ролей кандидата ничего не меняется', () => {
    expect(evaluateSemanticRole(['marketing'], undefined, 'Head of Growth').roleMatch).not.toBe(
      'none',
    );
  });
});
