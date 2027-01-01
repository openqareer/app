import { describe, expect, it } from 'vitest';
import { issueText, outdatedAmounts } from './annual-amounts-issue.mjs';

const amounts = { THRESHOLD: { amount: 53_100, year: 2027, source: 'https://example.test' } };
const on = (date) => outdatedAmounts(amounts, new Date(`${date}T00:00:00Z`));

describe('annual amounts reminder', () => {
  it('stays silent until December of the amount year', () => {
    expect(issueText(on('2027-11-30'))).toBe('');
  });

  it('asks for the next year from December and keeps asking in January', () => {
    expect(issueText(on('2027-12-01'))).toContain('| THRESHOLD | 53100 | 2027 | 2028 |');
    expect(issueText(on('2028-01-01'))).toContain('| 2027 | 2028 |');
  });
});
