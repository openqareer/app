// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';

/** B869: запись о месте работы из импорта — данные для экрана профиля, а не утверждение. */
const RECORD =
  'Место работы\nДолжность: Операционный директор\nРаботодатель: Техно\nТекущая роль: Нет\nНавыки на этом месте: P&L';
const fact = (id: string, statement: string) => ({
  id,
  statement,
  confidence: 'candidate-reported',
});

vi.mock('../../coach/candidateSnapshotApi', () => ({
  getCandidate: vi.fn(async () => ({
    memory: [fact('record', RECORD), fact('claim', 'Вырастил выручку на 20 % за год')],
  })),
}));

const { LetterFacts } = await import('./LetterFacts');

describe('«Проверьте факты» (B869)', () => {
  let view: Mounted | undefined;
  afterEach(() => view?.unmount());

  async function render(ids: readonly string[]) {
    view = mount(<LetterFacts ids={ids} onRebuild={null} />);
    await act(async () => undefined);
    return view.container;
  }

  it('asks to check claims, not a raw workplace record', async () => {
    const screen = await render(['record', 'claim']);
    expect(screen.textContent).toContain('Вырастил выручку на 20 % за год');
    expect(screen.textContent).not.toContain('Должность:');
    expect(screen.querySelectorAll('li')).toHaveLength(1);
  });

  it('shows no block when the letter stands only on records', async () => {
    const screen = await render(['record']);
    expect(screen.textContent).toBe('');
  });
});
