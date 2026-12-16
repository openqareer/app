// @vitest-environment jsdom
import { act, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { click, mount, type Mounted } from '../kit/testDom';
import { ResumeMeta } from './RoleResumeMeta';
import type { RoleLanguagesState } from './useRoleLanguages';

const draft = {
  languages: [
    { id: '1', name: 'Русский' },
    { id: '2', name: 'Английский' },
  ],
} as unknown as ResumeDraft;

vi.mock('../../resume/resumeApi', () => ({
  getResumeStudio: async () => ({ draft: null }),
}));
vi.mock('./roleResume', () => ({ roleResumeFromProfile: () => ({}) }));

/** Число страниц приходит по команде теста; без неё запрос висит. */
const pending: ((count: number) => void)[] = [];
vi.mock('./roleResumeApi', () => ({
  roleResumePages: () => new Promise<number>((resolve) => pending.push(resolve)),
}));

const pagesArrive = () => act(async () => pending.splice(0).forEach((resolve) => resolve(2)));

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  pending.length = 0;
});

function render(items: RoleLanguagesState['items'], save = vi.fn(async () => undefined)) {
  view = mount(<ResumeMeta title="CTO" draft={draft} choices={{ items, save }} as="p" />);
  return { mounted: view, save };
}

const button = (label: RegExp) =>
  [...document.querySelectorAll('button')].find((node) =>
    label.test(node.getAttribute('aria-label') ?? node.textContent ?? ''),
  ) ?? null;

describe('B854: строка языков резюме под роль', () => {
  it('пока выбор не прочитан, языки не называем', () => {
    expect(render(null).mounted.container.textContent).toBe('');
  });

  it('без своего списка — языки профиля, свой список заменяет их', () => {
    expect(render([]).mounted.container.textContent).toBe('Русский и английский');
    view?.unmount();
    const own = render([{ title: 'CTO', languages: ['Русский'] }]);
    expect(own.mounted.container.textContent).toBe('Русский');
  });

  it('снятый язык сохраняется списком роли, без единого языка сохранить нельзя', async () => {
    const { save } = render([]);
    click(button(/изменить языки/u));
    const boxes = () => [...document.querySelectorAll<HTMLInputElement>('.rr-lang-list input')];
    click(boxes()[1]!);
    await act(async () => click(button(/^Сохранить$/u)));
    expect(save).toHaveBeenCalledWith('CTO', ['Русский']);

    click(button(/изменить языки/u));
    click(boxes()[0]!);
    click(boxes()[1]!);
    expect(button(/^Сохранить$/u)?.disabled).toBe(true);
  });

  it('B811: под названием резюме только названия языков, уровень остаётся в списке языков', () => {
    const leveled = {
      languages: [
        { id: '1', name: 'английский (свободно)' },
        { id: '2', name: 'французский (разговорный)' },
      ],
    } as unknown as ResumeDraft;
    view = mount(
      <ResumeMeta title="CTO" draft={leveled} choices={{ items: [], save: vi.fn() }} as="p" />,
    );

    expect(view.container.textContent).toBe('Английский и французский');
  });
});

/** Как на экране: после сохранения у роли появляется свой список, и число страниц читается заново. */
function Saving() {
  const [items, setItems] = useState<NonNullable<RoleLanguagesState['items']>>([]);
  const save = async (title: string) => setItems([{ title, languages: ['Русский'] }]);
  return <ResumeMeta title="CTO" draft={draft} choices={{ items, save }} as="p" />;
}

describe('B799: кнопка языков не пересоздаётся, когда приходит число страниц', () => {
  it('открытый выбор языков остаётся открытым, кнопка та же', async () => {
    render([]);
    const trigger = button(/изменить языки/u)!;
    click(trigger);
    await act(async () => undefined);
    await pagesArrive();

    expect(document.body.textContent).toContain('2 страницы');
    expect(document.querySelector('.rr-lang-list')).not.toBeNull();
    expect(button(/изменить языки/u)).toBe(trigger);
  });

  it('после «Сохранить» фокус остаётся на кнопке языков', async () => {
    view = mount(<Saving />);
    await act(async () => undefined);
    await pagesArrive();
    const trigger = button(/изменить языки/u)!;
    trigger.focus();
    click(trigger);
    click(document.querySelectorAll<HTMLInputElement>('.rr-lang-list input')[1]!);
    await act(async () => click(button(/^Сохранить$/u)));
    await pagesArrive();

    expect(button(/изменить языки/u)).toBe(trigger);
    expect(document.activeElement).toBe(trigger);
  });
});
