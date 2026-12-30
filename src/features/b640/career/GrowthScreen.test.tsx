// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { nodeByCode } from '../routes';
import { GrowthScreen } from './GrowthScreen';

const openConsultant = vi.hoisted(() => vi.fn());
const results = vi.hoisted(() => ({ items: [] as object[] }));
const noGoal = vi.hoisted(() => ({ count: null as number | null }));
vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ openConsultant }),
  useScreenChrome: () => undefined,
}));
vi.mock('../today/useLoad', () => ({
  useLoad: () => ({
    state: 'ready',
    retry: () => undefined,
    data: noGoal.count !== null ? {
      state: 'no_goal',
      company: 'Вектор Банк',
      title: 'Руководитель разработки',
      diaryResults: noGoal.count,
    } : {
      state: 'ready',
      company: 'Вектор Банк',
      title: 'Руководитель разработки',
      goal: { kind: 'promotion', chosenAt: '2026-01-12T10:00:00.000Z', targetRole: null },
      steps: [
        {
          title: 'План 90 дней закрыт',
          sub: '1 марта',
          state: 'done',
          source: 'из плана 30-60-90',
        },
      ],
      arguments: results.items,
      wage: null,
    },
  }),
}));

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  results.items = [];
  noGoal.count = null;
  vi.useRealTimers();
});

describe('S12 «Работаю»: действия цели по макету', () => {
  it('«Открыть план» и «Подготовить разговор», без «Сменить цель»; разговор ведёт к консультанту', () => {
    view = mount(<GrowthScreen node={nodeByCode('s12')!} />);
    const lead = view.container.querySelector('section.cr-next');
    const buttons = [...(lead?.querySelectorAll('.cr-form-act .btn') ?? [])];
    expect(buttons.map((item) => item.textContent)).toEqual([
      'Открыть план',
      'Подготовить разговор',
    ]);
    // «Назвать роль» стоит в строке подписи поля цели, не среди действий.
    expect(lead?.querySelector('.cr-lab-row .btn')?.textContent).toBe('Назвать роль');
    expect(buttons[0]?.className).toBe('btn is-primary is-lg');
    click(buttons[1] ?? null);
    expect(openConsultant).toHaveBeenCalledOnce();
  });

  it('у шага цели нет ни ⓘ, ни пометки источника', () => {
    view = mount(<GrowthScreen node={nodeByCode('s12')!} />);
    const steps = view.container.querySelector('ol.steps');
    expect(steps?.querySelector('button')).toBeNull();
    expect(steps?.textContent).not.toContain('30-60-90');
  });

  it('заголовок называет целевую роль, а без неё — нынешнюю должность', () => {
    view = mount(<GrowthScreen node={nodeByCode('s12')!} />);
    expect(view.container.querySelector('#grow-title')?.textContent).toBe(
      'Руководитель разработки в «Вектор Банк»',
    );
  });
});

describe('S12: «Ваши результаты за год»', () => {
  const entry = (id: string, date: string) => ({ id, date, text: id, weekStart: date });

  it('записи старше 12 месяцев не показываются', () => {
    vi.useFakeTimers({ now: new Date('2026-12-09T12:00:00.000Z') });
    results.items = [entry('Свежий итог', '2026-09-12'), entry('Старый итог', '2024-06-03')];
    view = mount(<GrowthScreen node={nodeByCode('s12')!} />);
    expect(view.container.textContent).toContain('Свежий итог');
    expect(view.container.textContent).not.toContain('Старый итог');
  });

  it('за год записей нет — то же, что при пустом списке', () => {
    vi.useFakeTimers({ now: new Date('2026-12-09T12:00:00.000Z') });
    results.items = [entry('Старый итог', '2024-06-03')];
    view = mount(<GrowthScreen node={nodeByCode('s12')!} />);
    expect(view.container.textContent).toContain('В дневнике пока нет записанных результатов.');
  });
});

describe('B876: «Дневник за год» без цели (s12a)', () => {
  const side = (count: number) => {
    noGoal.count = count;
    view = mount(<GrowthScreen node={nodeByCode('s12')!} />);
    return view.container.querySelector('#diary-title')!.closest('section')!.textContent;
  };

  it('показывает число записей о результатах', () => {
    expect(side(12)).toContain(
      '12 записей о результатах из итогов недели. Из них соберём аргументы, когда выберете цель.',
    );
  });

  it('склоняет число', () => {
    expect(side(1)).toContain('1 запись о результатах');
  });

  it('при нуле строки нет, ссылка на дневник остаётся', () => {
    const text = side(0);
    expect(text).not.toContain('записей');
    expect(text).toContain('Открыть дневник');
  });
});
