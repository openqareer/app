// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { SkillQuestionDesk, SkillResultDesk } from './SkillDesk';
import type { SkillResultProps } from './SkillResult';
import { acceptedTitle, confirmedTitle } from './skillCheckModel';

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const position = { label: 'Управление сроками', number: 5, total: 6 };
const button = (name: string) =>
  [...view!.container.querySelectorAll('button')].find((item) => item.textContent === name) ?? null;

describe('проверка навыков на 1440 (career-skills.html)', () => {
  it('вопрос: прогресс, «Проверить ответ», «Продолжить позже»', () => {
    const onLater = vi.fn();
    view = mount(
      <SkillQuestionDesk
        position={position}
        title="Сроки сорвались. Что сделаете?"
        answer="Разберу причины."
        busy={false}
        failed={false}
        onChange={() => undefined}
        onSubmit={() => undefined}
        onRetry={() => undefined}
        onLater={onLater}
      />,
    );
    expect(view.container.textContent).toContain('Вопрос 5 из 6');
    expect(view.container.querySelector('[role="progressbar"]')).not.toBeNull();
    expect(button('Проверить ответ')).not.toBeNull();
    click(button('Продолжить позже'));
    expect(onLater).toHaveBeenCalledOnce();
  });

  it('результат: главное действие подтверждает навык по имени, принятый — ведёт дальше', () => {
    const render = (decision: 'pending' | 'accepted') => {
      view?.unmount();
      const record = {
        assessmentCase: { skillName: 'Kubernetes' },
        evaluation: { grade: 'confirmed', criteria: [] },
        decision,
      } as unknown as SkillResultProps['record'];
      view = mount(
        <SkillResultDesk
          position={position}
          record={record}
          busy={false}
          failed={false}
          onNext={() => undefined}
          onAgain={() => undefined}
          onAppeal={async () => true}
        />,
      );
    };
    render('pending');
    expect(button('Подтвердить «Kubernetes»')).not.toBeNull();
    render('accepted');
    expect(button('Следующий вопрос')).not.toBeNull();
  });

  it('после отправки замечания поле закрыто и пусто', async () => {
    const record = {
      assessmentCase: { skillName: 'Kubernetes' },
      evaluation: { grade: 'confirmed', criteria: [] },
      decision: 'pending',
    } as unknown as SkillResultProps['record'];
    const onAppeal = vi.fn(async () => true);
    view = mount(
      <SkillResultDesk
        position={position}
        record={record}
        busy={false}
        failed={false}
        onNext={() => undefined}
        onAgain={() => undefined}
        onAppeal={onAppeal}
      />,
    );
    const field = () => view!.container.querySelector('textarea')!;
    view.container.querySelector('details')!.open = true;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(
        field(),
        'Не учли сроки',
      );
      field().dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => button('Отправить на пересмотр')!.click());
    expect(onAppeal).toHaveBeenCalledWith('Не учли сроки');
    expect(view.container.querySelector('details')!.open).toBe(false);
    expect(field().value).toBe('');
  });

  it('заголовки результата и итога', () => {
    const mark = (grade: string) => ({ grade }) as never;
    expect(
      acceptedTitle({
        grade: 'partial',
        criteria: [mark('confirmed'), mark('confirmed'), mark('partial')],
      }),
    ).toBe('Ответ засчитан: 2 пункта из 3');
    expect(confirmedTitle(4, 6)).toBe('Подтверждено 4 навыка из 6');
    expect(confirmedTitle(1, 6)).toBe('Подтверждено 1 навык из 6');
  });
});
