import { describe, expect, it } from 'vitest';
import { mergeQuarantine, quarantineCandidates, quarantinePattern } from './flaky-quarantine.mjs';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const rec = (ref, status, over = {}) => ({
  kind: 'e2e',
  ref,
  sha: ref,
  createdAt: '2026-12-10T08:00:00Z',
  tests: [{ status, file: 'e2e/a.spec.ts', title: 'открывается', error: 'Timeout' }],
  ...over,
});

describe('flaky-quarantine', () => {
  it('прошёл при повторе в двух разных ветках за сутки — кандидат', () => {
    const found = quarantineCandidates([rec('pr-1', 'flaky'), rec('pr-2', 'flaky')], NOW);
    expect(found).toEqual([
      { file: 'e2e/a.spec.ts', title: 'открывается', error: 'Timeout', branches: 2 },
    ]);
  });

  it('одна ветка, упавший насовсем, старый отчёт и unit — не кандидаты', () => {
    expect(quarantineCandidates([rec('pr-1', 'flaky'), rec('pr-1', 'flaky')], NOW)).toEqual([]);
    expect(quarantineCandidates([rec('pr-1', 'failed'), rec('pr-2', 'failed')], NOW)).toEqual([]);
    const old = { createdAt: '2026-12-08T08:00:00Z' };
    expect(
      quarantineCandidates([rec('pr-1', 'flaky', old), rec('pr-2', 'flaky', old)], NOW),
    ).toEqual([]);
    const unit = { kind: 'unit' };
    expect(
      quarantineCandidates([rec('pr-1', 'flaky', unit), rec('pr-2', 'flaky', unit)], NOW),
    ).toEqual([]);
  });

  it('уже стоящая в карантине запись не дублируется', () => {
    const existing = [
      { file: 'e2e/a.spec.ts', title: 'открывается', since: '2026-12-01', reason: '' },
    ];
    const candidate = { file: 'e2e/a.spec.ts', title: 'открывается', error: 'x', branches: 2 };
    expect(mergeQuarantine(existing, [candidate], '2026-12-10').added).toEqual([]);
    const fresh = { file: 'e2e/b.spec.ts', title: 'второй', error: 'y', branches: 3 };
    expect(mergeQuarantine(existing, [fresh], '2026-12-10').list).toHaveLength(2);
  });

  it('шаблон grepInvert совпадает с полным именем и экранирует символы', () => {
    const pattern = quarantinePattern([{ file: 'e2e/a.spec.ts', title: 'шаг (1) [x]' }]);
    expect(pattern.test('e2e/a.spec.ts › группа › шаг (1) [x]')).toBe(true);
    expect(pattern.test('e2e/a.spec.ts › шаг 1')).toBe(false);
    expect(quarantinePattern([])).toBeNull();
  });
});
