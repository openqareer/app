import { describe, expect, it } from 'vitest';
import { issueText, patchedVersion } from './audit-main-issue.mjs';

describe('audit issue for main', () => {
  it('reads the fixed version from the vulnerable range', () => {
    expect(patchedVersion('>=7.0.0 <7.3.2')).toBe('7.3.2');
    expect(patchedVersion('<=6.4.2')).toBe('выше 6.4.2');
    expect(patchedVersion('<5.0.1 || >=6.0.0 <6.2.0')).toBe('5.0.1, 6.2.0');
    expect(patchedVersion('>=0.0.0')).toBe('не выпущена');
  });

  it('lists GHSA, package and fixed version', () => {
    const body = issueText([
      { id: 'GHSA-aaaa', packageName: 'vite', severity: 'high', title: 'a|b', range: '<7.3.2' },
    ]);
    expect(body).toContain('| GHSA-aaaa | vite | high | 7.3.2 | a\\|b |');
  });

  it('is empty when nothing blocks, so the issue gets closed', () => {
    expect(issueText([])).toBe('');
  });
});
