// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { ConditionsForm } from './ConditionsForm';

// Ссылка кабинета живёт только внутри оболочки.
vi.mock('../kit', async (original) => ({
  ...(await original<typeof import('../kit')>()),
  Link: ({ to, children }: { to: string; children: string }) => <a href={to}>{children}</a>,
}));
vi.mock('../account/appPreferencesApi', () => ({ preferredMoneyCurrency: async () => 'USD' }));
vi.mock('./conditionFacets', () => ({ useConditionFacets: () => undefined }));
const hh = vi.hoisted(() => ({ offered: true }));
vi.mock('../profile/hhOffer', () => ({ useHhOffered: () => hh.offered }));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const VALUE = {
  geography: { selected: ['Москва'], isRelocationEnabled: false },
  salaryFrom: { amountRubles: 250_000, showWithoutSalary: true },
  format: { office: false, hybrid: true, remote: false },
  stopList: [],
};

function show(onSave = vi.fn(), onUndo = vi.fn(), undoFailed = false) {
  view = mount(
    <ConditionsForm
      value={VALUE}
      busy={false}
      failed={false}
      saved={false}
      undoFailed={undoFailed}
      onSave={onSave}
      onUndo={onUndo}
    />,
  );
  return view.container;
}

const button = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll('button')].find((node) => node.textContent === text)!;

describe('ConditionsForm на 390', () => {
  it('три плитки «Где работать», форматы без «Удалённо» и стоп-лист строкой', () => {
    const root = show();
    const tiles = [...root.querySelectorAll('.cc-wt')].map((node) => node.textContent);
    expect(tiles).toEqual(['В России', 'Удалённо', 'За рубежом']);
    const formats = [...root.querySelectorAll('.cc-format .chip')].map((node) => node.textContent);
    expect(formats).toEqual(['В офисе', 'Гибрид']);
    expect(button(root, 'Стоп-лист').getAttribute('aria-expanded')).toBe('false');
  });

  it('«Повторить» после неудачной отмены повторяет отмену, а не сохраняет черновик', () => {
    const onSave = vi.fn();
    const onUndo = vi.fn();
    const root = show(onSave, onUndo, true);
    click(button(root, 'Повторить'));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('плитка «Удалённо» попадает в сохраняемый формат', () => {
    const onSave = vi.fn();
    const root = show(onSave);
    click(button(root, 'Удалённо'));
    click(button(root, 'Сохранить условия'));
    expect(onSave.mock.calls[0]![0]).toMatchObject({
      geography: { selected: ['Москва'] },
      format: { office: false, hybrid: true, remote: true },
    });
  });
});

describe('B845: «Где работать» там, где hh.ru не предлагают', () => {
  afterEach(() => {
    hh.offered = true;
  });
  const russian = (root: HTMLElement) =>
    [...root.querySelectorAll('.cc-wt, .cc-wp .chip, .chips .chip')]
      .map((node) => node.textContent ?? '')
      .filter((text) => /В России|За рубежом|Из России/u.test(text));
  const form = (selected: string[]) => {
    hh.offered = false;
    view = mount(
      <ConditionsForm
        value={{ ...VALUE, geography: { selected, isRelocationEnabled: false } }}
        busy={false}
        failed={false}
        saved={false}
        undoFailed={false}
        onSave={vi.fn()}
        onUndo={vi.fn()}
      />,
    );
    return view.container;
  };

  it('Россию «своей страной» не называет', () => {
    expect(russian(form([]))).toEqual([]);
  });

  it('уже выбранное оставляет, чтобы его можно было снять', () => {
    expect(russian(form(['Москва']))).toContain('В России');
  });
});

describe('B935: новая сумма пишется с выбранной валютой', () => {
  it('пустое поле, выбраны доллары — сохраняется USD', async () => {
    const onSave = vi.fn();
    view = mount(
      <ConditionsForm
        value={{ ...VALUE, salaryFrom: { amountRubles: null, showWithoutSalary: true } }}
        busy={false}
        failed={false}
        saved={false}
        undoFailed={false}
        onSave={onSave}
        onUndo={vi.fn()}
      />,
    );
    const root = view.container;
    const input = root.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!;
    await act(async () => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setValue.call(input, '3000');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => click(button(root, 'Сохранить условия')));
    expect(onSave.mock.calls[0]![0].salaryFrom).toMatchObject({
      amountRubles: 3_000,
      currency: 'USD',
    });
  });
});

describe('B922: «Где у вас есть право на работу»', () => {
  it('страны из профиля отмечены, найденная добавляется, снятая не сохраняется', async () => {
    const onSave = vi.fn();
    view = mount(
      <ConditionsForm value={{ ...VALUE, workCountries: ['RS'] }} busy={false} failed={false} saved={false} onSave={onSave} onUndo={vi.fn()} />,
    );
    const group = view.container.querySelector<HTMLElement>('[data-field="work-countries"]')!;
    expect(group.textContent).toContain('Где у вас есть право на работу');
    expect(button(group, 'Сербия').getAttribute('aria-pressed')).toBe('true');
    // Утверждённые блоки не сдвигаются: группа стоит последней.
    expect(group.nextElementSibling?.matches('.cc-cancel, .cr-form-act')).toBe(true);
    click(button(group, 'Страна'));
    await act(async () => {
      const input = group.querySelector<HTMLInputElement>('input[type="search"]')!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'казах');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    click(button(group, 'Казахстан'));
    click(button(group, 'Сербия'));
    click(button(view.container, 'Сохранить условия'));
    expect(onSave.mock.calls[0]![0].workCountries).toEqual(['KZ']);
  });

  it('стран нет и по ссылке не пришли: экран как в макете', () => {
    expect(show().querySelector('[data-field="work-countries"]')).toBeNull();
  });
});
