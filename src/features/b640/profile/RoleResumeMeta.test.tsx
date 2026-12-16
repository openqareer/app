// @vitest-environment jsdom
import { act } from 'react';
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

let view: Mounted | null = null;
afterEach(() => view?.unmount());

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
