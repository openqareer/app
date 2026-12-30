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
    memory: [
      fact('english', 'Improved profitability from 16% to 40%'),
      fact('record', RECORD),
      fact('claim', 'Вырастил выручку на 20 % за год'),
    ],
  })),
}));

const translated = vi.fn(async (_ids: readonly string[], language: string) =>
  language === 'ru' ? { english: 'Повысил рентабельность с 16% до 40%' } : {},
);
vi.mock('./factTranslationsApi', () => ({
  readFactTranslations: (ids: readonly string[], language: string) => translated(ids, language),
}));

vi.mock('../../coach/coachApi', () => ({ changeMemory: vi.fn(async () => undefined) }));

const { LetterFacts } = await import('./LetterFacts');
const { changeMemory } = await import('../../coach/coachApi');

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

  it('у русского письма английский факт показан по-русски, а при сбое перевода — как есть', async () => {
    view = mount(<LetterFacts ids={['english', 'claim']} language="ru" onRebuild={null} />);
    await act(async () => undefined);
    expect(view.container.textContent).toContain('Повысил рентабельность с 16% до 40%');
    expect(view.container.textContent).not.toContain('Improved');
    expect(view.container.textContent).toContain('Вырастил выручку на 20 % за год');
    view.unmount();
    translated.mockRejectedValueOnce(new Error('offline'));
    view = mount(<LetterFacts ids={['english']} language="ru" onRebuild={null} />);
    await act(async () => undefined);
    expect(view.container.textContent).toContain('Improved profitability from 16% to 40%');
  });

  it('«Сохранить» без правки не пишет перевод поверх факта; правка сохраняется как написана', async () => {
    const changed = vi.mocked(changeMemory);
    changed.mockClear();
    view = mount(<LetterFacts ids={['english']} language="ru" onRebuild={null} />);
    await act(async () => undefined);
    const press = (label: string) =>
      click([...view!.container.querySelectorAll('button')].find((b) => b.textContent === label)!);
    press('Исправить');
    press('Сохранить');
    await act(async () => undefined);
    expect(changed).not.toHaveBeenCalled();
    expect(view.container.querySelector('textarea')).toBeNull();
    press('Исправить');
    const field = view.container.querySelector('textarea')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(
        field,
        'Мой текст',
      );
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    press('Сохранить');
    await act(async () => undefined);
    expect(changed).toHaveBeenCalledWith('english', { action: 'correct', statement: 'Мой текст' });
  });
});
