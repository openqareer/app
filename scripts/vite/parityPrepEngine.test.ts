// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { resolveParityPrepEngine } from './parityPrepEngine.ts';

const PREP_API = '/repo/src/features/b640/interview/data/prepApi.ts';
const SPECIFIER = '../../../interview/interviewPrepEngine';

describe('resolveParityPrepEngine', () => {
  it('подменяет движок только для загрузки «Подготовки»', () => {
    expect(resolveParityPrepEngine(SPECIFIER, PREP_API)).toMatch(/prepEngineMockup\.ts$/);
  });

  it('не трогает остальные импорты движка, в том числе из самой подмены', () => {
    const others = ['/repo/e2e/b640/parity/prepEngineMockup.ts', '/repo/src/features/a.ts'];
    for (const importer of [...others, undefined]) {
      expect(resolveParityPrepEngine(SPECIFIER, importer)).toBeNull();
    }
    expect(resolveParityPrepEngine('../model/prepModel', PREP_API)).toBeNull();
  });
});
