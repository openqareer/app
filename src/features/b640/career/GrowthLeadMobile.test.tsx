// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { GrowthLeadMobile } from './GrowthLeadMobile';

const openConsultant = vi.hoisted(() => vi.fn());
vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ openConsultant, navigate: () => undefined, search: '' }),
}));
vi.mock('../today/useLoad', () => ({ useLoad: () => ({ state: 'ready', data: 240_000 }) }));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const data = {
  company: 'Норд Строй',
  title: 'Руководитель проектного офиса',
  goal: { kind: 'promotion', chosenAt: '2026-12-01T10:00:00.000Z' },
  wage: null,
} as unknown as Parameters<typeof GrowthLeadMobile>[0]['data'];

describe('B839: career#rost на 390', () => {
  it('строка дохода и цели, четыре варианта, «Открыть план» и «Подготовить разговор»', () => {
    view = mount(<GrowthLeadMobile data={data} wage={null} onSaved={() => undefined} />);
    const text = view.container.textContent?.replace(/\s/gu, ' ') ?? '';
    expect(text).toContain('Сейчас 240 000 ₽ · цель выбрана 1 декабря');
    expect(text).toContain('Чего хотите через год');
    expect([...view.container.querySelectorAll('.chip')].map((chip) => chip.textContent)).toEqual([
      'Повышение',
      'Прибавка',
      'Другая роль',
      'Остаюсь',
    ]);
    expect(view.container.querySelector('a.is-primary')?.textContent).toBe('Открыть план');
    click(view.container.querySelector('button.btn.is-quiet'));
    expect(openConsultant).toHaveBeenCalledOnce();
  });
});
