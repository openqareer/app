// @vitest-environment jsdom
import { act, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProfilePackageView } from '../../../../shared/profilePackage';
import type { AuthUser } from '../../coach/coachApi';
import { click, mount, type Mounted } from '../kit/testDom';
import { ShellProvider } from '../shell/ShellContext';
import { PackageCard, type ActOnPackage } from './PackageCard';
import { draftOf, placePackages, withDraft, type PackageDecisions } from './packageModel';

const PACK: ProfilePackageView = {
  id: 'p1',
  messageId: 'u1',
  messageIds: ['u1'],
  status: 'proposed',
  lines: [
    { id: 'l1', kind: 'about', group: '', text: 'Веду склад.', previous: 'Кладовщик.' },
    {
      id: 'l2',
      kind: 'place',
      group: 'Склад Юг',
      text: 'Бригадир · Склад Юг',
      period: { startDate: '2021', current: true },
    },
    {
      id: 'l3',
      kind: 'result',
      group: 'Склад Юг',
      text: 'Сократил ошибки на 40 %',
      dependsOn: 'l2',
    },
    { id: 'l4', kind: 'teamSize', group: 'Склад Север', text: '9' },
    { id: 'l5', kind: 'remove', group: 'Склад Север', text: '', previous: 'Старая строка' },
    { id: 'l6', kind: 'skill', group: '', text: 'Адресное хранение' },
  ],
};

const session = { username: 'a.test', candidateId: 'c1' } as unknown as AuthUser;

function Card({
  item,
  onAct,
}: {
  readonly item: ProfilePackageView;
  readonly onAct: ActOnPackage;
}) {
  const [decisions, setDecisions] = useState<PackageDecisions>(new Map());
  return (
    <PackageCard
      item={item}
      onAct={onAct}
      draft={draftOf(item, decisions)}
      onDraft={(draft) => setDecisions((current) => withDraft(item, draft, current))}
    />
  );
}

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  view = null;
});

function show(item: ProfilePackageView, onAct = vi.fn().mockResolvedValue(undefined)) {
  view = mount(
    <ShellProvider
      value={{
        session,
        path: '/app/profile',
        search: '',
        match: null,
        consultantRoute: null,
        navigate: vi.fn(),
        signOut: async () => undefined,
        theme: 'light',
        setTheme: () => undefined,
      }}
    >
      <Card item={item} onAct={onAct} />
    </ShellProvider>,
  );
  return { root: view.container, onAct };
}

const button = (root: HTMLElement, name: string) =>
  [...root.querySelectorAll('button')].find(
    (item) => item.textContent === name || item.getAttribute('aria-label') === name,
  ) ?? null;
const press = async (root: HTMLElement, name: string) => {
  click(button(root, name));
  await act(async () => undefined);
};
const boxes = (root: HTMLElement) => [...root.querySelectorAll<HTMLInputElement>('.pk-i > input')];
const type = (root: HTMLElement, value: string) =>
  act(() => {
    const area = root.querySelector('textarea')!;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(area, value);
    area.dispatchEvent(new Event('input', { bubbles: true }));
  });

describe('пакет правок профиля', () => {
  it('показывает строки по разделам, даты нового места и что было', () => {
    const { root } = show(PACK);
    expect(root.querySelector('h3')?.textContent).toBe('Правки профиля · 6');
    expect([...root.querySelectorAll('h4')].map((item) => item.textContent)).toEqual([
      'О себе',
      'Склад Юг · новое место',
      'Склад Юг · результаты',
      'Склад Север · команда',
      'Склад Север · убрать',
      'Навыки',
    ]);
    expect(root.textContent).toContain('2021 — сейчас');
    expect(root.textContent).toContain('9\u00a0человек');
    expect(root.textContent).toContain('40\u00a0%');
    expect(root.querySelector('.pk-was p')?.textContent).toBe('Кладовщик.');
  });

  it('вносит одним нажатием с исключёнными и поправленными строками', async () => {
    const { root, onAct } = show(PACK);
    await press(root, 'Адресное хранение');
    expect(button(root, 'Адресное хранение')?.getAttribute('aria-pressed')).toBe('false');
    await press(root, 'Исправить: Веду склад.');
    type(root, 'Веду два склада.');
    await press(root, 'Сохранить');
    expect(root.querySelector('h3')?.textContent).toBe('Правки профиля · 5');
    await press(root, 'Внести в профиль');
    expect(onAct).toHaveBeenCalledWith('p1', 'apply', {
      excluded: ['l6'],
      edits: [{ id: 'l1', text: 'Веду два склада.' }],
    });
  });

  it('без нового места его строки не вносятся, включённая строка возвращает место', () => {
    const { root } = show(PACK);
    click(boxes(root)[1]!);
    expect(boxes(root).map(({ checked }) => checked)).toEqual([true, false, false, true, true]);
    click(boxes(root)[2]!);
    expect(boxes(root).every(({ checked }) => checked)).toBe(true);
  });

  it('размер команды без числа не сохраняется', async () => {
    const { root } = show(PACK);
    await press(root, 'Исправить: 9');
    for (const text of ['большая', '0']) {
      type(root, text);
      expect(button(root, 'Сохранить')?.disabled).toBe(true);
      expect(button(root, 'Внести в профиль')?.disabled).toBe(true);
    }
  });

  it('отказ стоит в карточке, «Повторить» шлёт то же решение', async () => {
    const onAct = vi.fn().mockRejectedValueOnce(new Error('сеть')).mockResolvedValue(undefined);
    const { root } = show(PACK, onAct);
    await press(root, 'Внести в профиль');
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Не внеслось');
    await press(root, 'Повторить');
    expect(onAct.mock.calls[1]).toEqual(onAct.mock.calls[0]);
    expect(root.querySelector('[role="alert"]')).toBeNull();
  });

  it('«Повторить» вносит выбор, который на экране сейчас', async () => {
    const onAct = vi.fn().mockRejectedValueOnce(new Error('сеть')).mockResolvedValue(undefined);
    const { root } = show(PACK, onAct);
    await press(root, 'Внести в профиль');
    await press(root, 'Адресное хранение');
    await press(root, 'Повторить');
    expect(onAct.mock.calls[1]![2]).toEqual({ excluded: ['l6'], edits: [] });
  });

  it('открытая правка вносится, «Отмена» возвращает прежний текст и фокус', async () => {
    const { root, onAct } = show(PACK);
    await press(root, 'Исправить: Веду склад.');
    type(root, 'Черновик');
    await press(root, 'Отмена');
    expect(root.textContent).toContain('Веду склад.');
    expect(document.activeElement).toBe(button(root, 'Исправить: Веду склад.'));
    await press(root, 'Исправить: Веду склад.');
    type(root, '  ');
    expect(button(root, 'Внести в профиль')?.disabled).toBe(true);
    type(root, 'Веду два склада.');
    await press(root, 'Внести в профиль');
    expect(onAct.mock.calls[0]![2].edits).toEqual([{ id: 'l1', text: 'Веду два склада.' }]);
  });

  it.each([
    ['applied', 'Внесено: 6', 'Отменить', 'revert'],
    ['reverted', 'Правки отменены', 'Вернуть', 'restore'],
    ['dismissed', 'Правки отменены', 'Вернуть', 'restore'],
    ['failed', 'Не удалось подготовить правки', 'Повторить', 'retry'],
  ] as const)('%s: итог и обратное действие', async (status, text, action, sent) => {
    const { root, onAct } = show({ ...PACK, status, appliedCount: 6 });
    expect(root.textContent).toContain(text);
    await press(root, action);
    expect(onAct.mock.calls[0]!.slice(0, 2)).toEqual(['p1', sent]);
  });

  it('пакет из одного вопроса карточки не даёт, вопрос стоит в ответе', () => {
    const asking = { ...PACK, lines: [], clarify: 'За какой срок?' };
    expect(show(asking).root.textContent).toBe('');
    const placed = placePackages(
      [
        { id: 'u1', role: 'user', content: 'рассказ' },
        { id: 'a1', role: 'assistant', content: 'ответ' },
      ],
      [asking],
    );
    expect(placed.questions.get('a1')).toBe('За какой срок?');
    expect(placed.after.get('a1')).toBe(asking);
  });

  it('о новом, которому не хватило места, говорит ответ консультанта, пока карточка в силе', () => {
    const noteOf = (over: Partial<ProfilePackageView>) =>
      placePackages(
        [
          { id: 'u1', role: 'user', content: 'рассказ' },
          { id: 'a1', role: 'assistant', content: 'ответ' },
        ],
        [
          {
            ...PACK,
            noRoom: [{ where: 'about', group: '', texts: ['Наставляю новичков.'] }],
            ...over,
          },
        ],
      ).questions.get('a1');
    expect(noteOf({})).toBe(
      'В «О себе» больше нет места, туда не вошло: Наставляю новичков. Сократите раздел и напишите мне об этом ещё раз.',
    );
    expect(noteOf({ clarify: 'За какой срок?' })).toMatch(/^За какой срок\?\n\nВ «О себе»/u);
    expect(noteOf({ status: 'dismissed' })).toBeUndefined();
    expect(
      noteOf({ noRoom: [], undone: [{ where: 'place', text: 'Исправь должность на ведущую.' }] }),
    ).toBe(
      'Не внесено: «Исправь должность на ведущую». Должность, название и даты места работы исправьте в «Профиле», в разделе «Опыт».',
    );
    expect(
      noteOf({ status: 'applied', undone: [{ where: 'profile', text: 'Убери телефон' }] }),
    ).toMatch(/^Не внесено: «Убери телефон»\. Исправьте это в «Профиле»\./u);
    const texts = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    expect(noteOf({ noRoom: [{ where: 'package', group: '', texts }] })).toContain(
      'не вошло: a; b; c; d; e и ещё 2. Внесите',
    );
  });
});
