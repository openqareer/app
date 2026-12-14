// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mount } from '../../../kit/testDom';
import { ProfileDesk } from './ProfileDesk';
import { applyLinkedinAbout, readLinkedinApplyTarget } from '../linkedinApply';
import { markOffersDone } from '../linkedinProfileApi';

vi.mock('../../../career/useNarrowScreen', () => ({ useNarrowScreen: () => false }));
vi.mock('../../../shell/ShellContext', () => ({
  useShell: () => ({ navigate: () => undefined }),
  useScreenChrome: () => undefined,
}));
vi.mock('../linkedinProfileApi', () => ({ markOffersDone: vi.fn(), requestOfferVariant: vi.fn() }));
vi.mock('../linkedinApply', async (original) => ({
  ...(await original<typeof import('../linkedinApply')>()),
  readLinkedinApplyTarget: vi.fn(),
  applyLinkedinAbout: vi.fn(),
}));

const flush = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
const offer = (key: string, text: string) => ({ key, variants: [text], doneAt: null });
const sections = [
  {
    id: 'headline' as const,
    current: 'Руковожу группой',
    offer: offer('headline', 'Новый заголовок'),
  },
  { id: 'about' as const, current: 'Было о себе', offer: offer('about', 'Стало о себе') },
];
const mounts: Array<ReturnType<typeof mount>> = [];

async function open() {
  const mounted = mount(<ProfileDesk initial={sections} />);
  mounts.push(mounted);
  await flush();
  return mounted.container;
}
const about = (root: HTMLElement) => root.querySelector('.b6-sec[aria-label="О себе"]')!;
const button = (scope: Element, label: string) =>
  [...scope.querySelectorAll('button')].find((item) => item.textContent === label) ?? null;

beforeEach(() => {
  vi.mocked(readLinkedinApplyTarget).mockResolvedValue({ profile: 'ivan' });
  vi.mocked(markOffersDone).mockResolvedValue({ done: { about: '2026-12-15T00:00:00Z' } });
});
afterEach(() => {
  for (const mounted of mounts.splice(0)) mounted.unmount();
  vi.clearAllMocks();
});

describe('a03: «Применить» в приложении (B802)', () => {
  it('без приложения — только «Выполнено», ничего не пишется', async () => {
    vi.mocked(readLinkedinApplyTarget).mockResolvedValue(null);
    const root = await open();
    expect(button(about(root), 'Применить')).toBeNull();
    expect(button(about(root), 'Выполнено')).not.toBeNull();
    expect(applyLinkedinAbout).not.toHaveBeenCalled();
  });

  it('«Применить» только у «О себе»; само по себе ничего не пишется', async () => {
    const root = await open();
    expect(button(about(root), 'Применить')).not.toBeNull();
    expect(button(about(root), 'Выполнено')).toBeNull();
    expect(root.querySelectorAll('[aria-label^="Применить"]')).toHaveLength(1);
    expect(applyLinkedinAbout).not.toHaveBeenCalled();
  });

  it('одно нажатие — одна запись показанного текста; успех виден на месте и отмечается', async () => {
    vi.mocked(applyLinkedinAbout).mockResolvedValue(null);
    const root = await open();
    click(button(about(root), 'Применить')!);
    await flush();
    expect(applyLinkedinAbout).toHaveBeenCalledTimes(1);
    expect(applyLinkedinAbout).toHaveBeenCalledWith({
      profile: 'ivan',
      was: 'Было о себе',
      text: 'Стало о себе',
    });
    expect(about(root).textContent).toContain('Обновлено в LinkedIn');
    expect(button(about(root), 'Применить')).toBeNull();
    expect(markOffersDone).toHaveBeenCalledWith(['about']);
  });

  it('пока идёт запись, повторное нажатие невозможно', async () => {
    vi.mocked(applyLinkedinAbout).mockReturnValue(new Promise(() => undefined));
    const root = await open();
    click(button(about(root), 'Применить')!);
    await flush();
    expect(button(about(root), 'Применить')!.disabled).toBe(true);
    expect(about(root).textContent).toContain('Вносим текст в LinkedIn');
    expect(applyLinkedinAbout).toHaveBeenCalledTimes(1);
  });

  it('отказ виден на месте: можно повторить, открыть LinkedIn или отметить вручную', async () => {
    vi.mocked(applyLinkedinAbout).mockResolvedValue('not_signed_in');
    const root = await open();
    click(button(about(root), 'Применить')!);
    await flush();
    const scope = about(root);
    expect(scope.querySelector('[role="alert"]')!.textContent).toContain('Войдите в LinkedIn');
    expect(button(scope, 'Открыть LinkedIn')).not.toBeNull();
    expect(button(scope, 'Применить')!.disabled).toBe(false);
    expect(button(scope, 'Выполнено')).not.toBeNull();
    expect(markOffersDone).not.toHaveBeenCalled();
  });

  it('текст в LinkedIn уже другой — ход к импорту', async () => {
    vi.mocked(applyLinkedinAbout).mockResolvedValue('changed_since_import');
    const root = await open();
    click(button(about(root), 'Применить')!);
    await flush();
    expect(about(root).querySelector('[role="alert"] a')!.textContent).toBe('Обновить импорт');
  });
});
