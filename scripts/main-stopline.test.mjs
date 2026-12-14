import { describe, expect, it } from 'vitest';
import { stoplineAction } from './main-stopline.mjs';

const run = (over = {}) => ({
  event: 'push',
  head_branch: 'main',
  conclusion: 'failure',
  ...over,
});

describe('main-stopline', () => {
  it('красный main без задачи — открыть', () => {
    expect(stoplineAction(run(), null)).toBe('open');
    expect(stoplineAction(run({ event: 'workflow_dispatch' }), null)).toBe('open');
  });

  it('красный main при открытой задаче — ничего (одна задача на период)', () => {
    expect(stoplineAction(run(), 12)).toBe('none');
  });

  it('зелёный main закрывает открытую задачу', () => {
    expect(stoplineAction(run({ conclusion: 'success' }), 12)).toBe('close');
    expect(stoplineAction(run({ conclusion: 'success' }), null)).toBe('none');
  });

  it('прогон PR, другая ветка, отмена — стоп-линию не двигают', () => {
    expect(stoplineAction(run({ event: 'pull_request' }), null)).toBe('none');
    expect(stoplineAction(run({ head_branch: 'feature' }), null)).toBe('none');
    expect(stoplineAction(run({ conclusion: 'cancelled' }), 12)).toBe('none');
  });
});
