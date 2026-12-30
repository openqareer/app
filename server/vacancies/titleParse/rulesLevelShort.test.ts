import { describe, expect, it } from 'vitest';
import { inferRulesLevel } from './rulesLevel';

describe('B983: сокращённые руководящие названия', () => {
  it.each([
    ['Dir. of Procurement', 'head'],
    ['Dir, Enterprise Sales', 'head'],
    ['AVP, Procurement', 'vp'],
    ['Senior Director of Finance', 'vp'],
    ['Sr. Director, Finance', 'vp'],
    ['Sr. Dir. of Finance', 'vp'],
  ])('%s → %s', (title, level) => {
    expect(inferRulesLevel(title)).toBe(level);
  });

  it('«dir» в немецком названии директором не делает', () => {
    expect(inferRulesLevel('Softwareentwickler - wir bieten dir Homeoffice')).toBe('ic');
  });
});
