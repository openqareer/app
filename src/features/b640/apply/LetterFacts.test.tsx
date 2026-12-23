// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { PROFILE_CHANGED } from '../profile/profileChanged';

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

vi.mock('../../coach/coachApi', () => ({ changeMemory: vi.fn(async () => undefined) }));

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

  it('B845: после подтверждения факта сообщает, что профиль изменился', async () => {
    const changed = vi.fn();
    window.addEventListener(PROFILE_CHANGED, changed);
    const screen = await render(['claim']);
    click(screen.querySelector('li button'));
    await act(async () => undefined);
    window.removeEventListener(PROFILE_CHANGED, changed);
    expect(changed).toHaveBeenCalledTimes(1);
  });
});
