// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { SkillResult, type SkillResultProps } from './SkillResult';
import { hasNoSuggestions } from './useSkillCheck';

let view: Mounted | null = null;
afterEach(() => view?.unmount());

type Grade = 'confirmed' | 'partial' | 'not_confirmed';

const criteria = (grades: readonly Grade[]) =>
  grades.map((grade, index) => ({
    criterionId: ['context', 'actions', 'verification'][index],
    grade,
    explanation: `Пояснение ${index + 1}`,
  }));

function render(
  decision: 'pending' | 'accepted' | undefined,
  grade: Grade = 'confirmed',
  onAppeal: SkillResultProps['onAppeal'] = async () => true,
) {
  const calls = { onNext: vi.fn(), onSkip: vi.fn(), onFinish: vi.fn(), onAgain: vi.fn() };
  const grades: readonly Grade[] =
    grade === 'not_confirmed'
      ? ['not_confirmed', 'not_confirmed', 'not_confirmed']
      : ['confirmed', 'confirmed', 'not_confirmed'];
  const record = {
    assessmentCase: { skillName: 'Kubernetes' },
    evaluation: { grade, criteria: criteria(grades) },
    decision,
  } as unknown as SkillResultProps['record'];
  view = mount(
    <SkillResult
      position={{ label: 'Kubernetes', number: 2, total: 5 }}
      record={record}
      busy={false}
      failed={false}
      onAppeal={onAppeal}
      {...calls}
    />,
  );
  const button = (name: string) =>
    [...view!.container.querySelectorAll('button')].find((item) => item.textContent === name) ??
    null;
  return { ...calls, button, container: view.container };
}

describe('SkillResult: результат ответа на 390 по макету', () => {
  it('«Ответ засчитан», пункты, «Подтвердить «навык»» и три действия', () => {
    const { button, container, onNext, onSkip, onFinish, onAgain } = render('pending', 'partial');
    expect(container.querySelector('h2')?.textContent).toBe('Ответ засчитан: 2 пункта из 3');
    expect(container.textContent).toContain('Порядок действий');
    click(button('Подтвердить «Kubernetes»'));
    click(button('Следующий вопрос'));
    click(button('Завершить и посмотреть итог'));
    click(button('Пройти ещё раз'));
    for (const call of [onNext, onSkip, onFinish, onAgain]) expect(call).toHaveBeenCalledOnce();
  });

  it('принятый итог второй раз не подтверждают (B734)', () => {
    const { button, onNext } = render('accepted');
    expect(button('Подтвердить «Kubernetes»')).toBeNull();
    click(button('Следующий вопрос'));
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('незасчитанный ответ: чего не хватило, «Пройти ещё раз» и «Следующий вопрос»', () => {
    const { button, container } = render(undefined, 'not_confirmed');
    expect(container.querySelector('h2')?.textContent).toBe('Ответ не засчитан: 0 пунктов из 3');
    expect(container.textContent).toContain(
      'Не хватило: исходные данные и риск, порядок действий и проверка результата.',
    );
    expect(button('Пройти ещё раз')).not.toBeNull();
    expect(button('Следующий вопрос')).not.toBeNull();
    expect(container.querySelector('.is-primary')).toBeNull();
  });

  it('пока замечание пересматривается — строка «отправлен на пересмотр»', async () => {
    let done: (value: boolean) => void = () => undefined;
    const onAppeal = () =>
      new Promise<boolean>((resolve) => {
        done = resolve;
      });
    const { button, container } = render('pending', 'partial', onAppeal);
    click(container.querySelector('summary'));
    click(button('Исправить'));
    const field = container.querySelector('textarea')!;
    act(() => {
      const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
      set.call(field, 'Про повтор');
      field.dispatchEvent(new Event('input', { bubbles: true }));
    });
    click(button('Отправить на пересмотр'));
    const line = 'Ответ отправлен на пересмотр. Итог придёт сюда';
    expect(container.textContent).toContain(line);
    await act(async () => done(true));
    expect(container.textContent).not.toContain(line);
  });

  it('пустой шаг «Что добавить в профиль» распознаётся', () => {
    const run = (status: string, suggestions: unknown[]) =>
      ({ status, suggestions }) as unknown as Parameters<typeof hasNoSuggestions>[0];
    expect(hasNoSuggestions(run('suggestions', []))).toBe(true);
    expect(hasNoSuggestions(run('suggestions', [{}]))).toBe(false);
    expect(hasNoSuggestions(run('cases', []))).toBe(false);
  });
});
