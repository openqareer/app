import { describe, expect, it } from 'vitest';
import { createStartupSteps } from './startupSteps';

describe('createStartupSteps (B901)', () => {
  it('пишет в журнал каждый шаг: сколько он шёл и сколько прошло с начала', () => {
    const lines: { fields: Record<string, unknown>; message: string }[] = [];
    let clock = 1_000;
    const mark = createStartupSteps(
      { info: (fields, message) => lines.push({ fields, message }) },
      () => clock,
      'web',
    );
    clock += 120;
    mark('хранилище кандидатов');
    clock += 14_300;
    mark('справочник компаний');
    expect(lines).toEqual([
      { fields: { process: 'web', step: 'хранилище кандидатов', stepMs: 120, sinceStartMs: 120 }, message: 'start-step' },
      { fields: { process: 'web', step: 'справочник компаний', stepMs: 14_300, sinceStartMs: 14_420 }, message: 'start-step' },
    ]);
  });
});
