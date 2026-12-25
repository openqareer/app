// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { EmployerRepliesRow } from './EmployerRepliesRow';

const api = vi.hoisted(() => ({ grant: vi.fn(), revoke: vi.fn() }));
vi.mock('../../account/accountCapabilityConsentApi', () => ({
  grantAccountCapabilityConsent: api.grant,
  revokeAccountCapabilityConsent: api.revoke,
}));

const env = vi.hoisted(() => ({ desktop: true, hh: true, mobile: false }));
vi.mock('../kit', async (original) => ({
  ...(await original<typeof import('../kit')>()),
  useIsMobile: () => env.mobile,
}));
vi.mock('../../../services/desktop/desktopBridge', () => ({
  isTauriEnvironment: () => env.desktop,
}));
vi.mock('../profile/hhOffer', () => ({ useHhOffered: () => env.hh }));

let view: Mounted | null = null;
const changed = vi.fn();
const open = (granted: boolean) => {
  view = mount(
    <ul>
      <EmployerRepliesRow granted={granted} onChanged={changed} />
    </ul>,
  );
  return view.container;
};
const toggle = (root: ParentNode) => root.querySelector('[role="switch"]');
const button = (root: ParentNode, text: string) =>
  [...root.querySelectorAll('button')].find((item) => item.textContent?.trim() === text) ?? null;
const settle = () => act(async () => new Promise((done) => setTimeout(done, 0)));

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(env, { desktop: true, hh: true, mobile: false });
  api.grant.mockResolvedValue(undefined);
  api.revoke.mockResolvedValue(undefined);
});
afterEach(() => view?.unmount());

describe('B947: «Отвечать работодателям»', () => {
  it('выключено; включение сначала показывает поручение под строкой, ничего не выдавая', () => {
    const root = open(false);
    expect((toggle(root) as HTMLInputElement).checked).toBe(false);
    act(() => click(toggle(root)));
    expect(root.querySelector('.confirm')?.querySelectorAll('p')).toHaveLength(3);
    expect(api.grant).not.toHaveBeenCalled();
  });

  it('«Поручаю» выдаёт согласие', async () => {
    const root = open(false);
    act(() => click(toggle(root)));
    act(() => click(button(root, 'Поручаю')));
    await settle();
    expect(api.grant).toHaveBeenCalledExactlyOnceWith('employer_replies', 'employer_replies-v1.0');
    expect(changed).toHaveBeenCalled();
  });

  it('«Не сейчас» закрывает поручение без согласия', () => {
    const root = open(false);
    act(() => click(toggle(root)));
    act(() => click(button(root, 'Не сейчас')));
    expect(root.querySelector('.confirm')).toBeNull();
    expect(api.grant).not.toHaveBeenCalled();
  });

  it('390: «Поручаю» и «Не сейчас» стоят в закреплённой полосе, текст — над ней', () => {
    env.mobile = true;
    const root = open(false);
    act(() => click(toggle(root)));
    const dock = root.querySelector('.act-dock');
    expect([...(dock?.querySelectorAll('button') ?? [])].map((b) => b.textContent)).toEqual([
      'Поручаю',
      'Не сейчас',
    ]);
    expect(root.querySelector('.confirm button')).toBeNull();
  });

  it('выключение отзывает сразу', async () => {
    const root = open(true);
    act(() => click(toggle(root)));
    await settle();
    expect(api.revoke).toHaveBeenCalledExactlyOnceWith('employer_replies');
  });

  it('не в приложении на компьютере включать нечего', () => {
    env.desktop = false;
    expect(toggle(open(false))).toBeNull();
  });

  it('данное поручение видно и с телефона той же строкой: отозвать можно', () => {
    env.desktop = false;
    const root = open(true);
    expect(toggle(root)).not.toBeNull();
    expect(root.textContent).not.toContain('Отправляет только');
  });

  it('кому hh.ru не предлагают, строки нет', () => {
    env.hh = false;
    expect(toggle(open(false))).toBeNull();
  });
});
