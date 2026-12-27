// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../../coach/coachApi';
import { click, mount, type Mounted } from '../kit/testDom';
import { nodeByCode } from '../routes';
import { ShellProvider } from '../shell/ShellContext';
import { DataScreen } from './DataScreen';

const api = vi.hoisted(() => ({
  consents: vi.fn(),
  grant: vi.fn(),
  revoke: vi.fn(),
  pause: vi.fn(),
}));
const phone = vi.hoisted(() => ({ on: false }));

vi.mock('../profile/hhOffer', () => ({ useHhOffered: () => true }));
vi.mock('../kit', async (original) => ({
  ...(await original<typeof import('../kit')>()),
  useIsMobile: () => phone.on,
}));
vi.mock('../../account/accountCapabilityConsentApi', () => ({
  getAccountCapabilityConsents: api.consents,
  grantAccountCapabilityConsent: api.grant,
  revokeAccountCapabilityConsent: api.revoke,
}));
vi.mock('../../automation/automationApi', () => ({
  getCandidateAutomation: async () => ({ settings: { enabled: true, pausedUntil: null } }),
  pauseCandidateAutomation: api.pause,
  resumeCandidateAutomation: vi.fn(),
}));
vi.mock('../platforms/linkedin/linkedinQueueApi', () => ({ countScheduledPosts: async () => 0 }));
vi.mock('../../vacancies/recruiterContactsApi', () => ({
  getSearchConsent: async () => ({ granted: true }),
  setSearchConsent: vi.fn(),
}));
vi.mock('./accountDeletionApi', () => ({
  getAccountDeletion: async () => null,
  requestAccountDeletion: vi.fn(),
}));

const accepted = (...versions: string[]) => records(versions, null);
const revoked = (...versions: string[]) => records(versions, '2026-12-21T10:00:00.000Z');
const records = (versions: string[], revokedAt: string | null) =>
  versions.map((version) => ({
    capability: 'actions_on_behalf',
    versionId: `actions_on_behalf-${version}`,
    grantedAt: '2026-12-20T10:00:00.000Z',
    revokedAt,
  }));

let view: Mounted | null = null;
const settle = () =>
  act(async () => {
    await new Promise((done) => setTimeout(done, 0));
  });

async function open(): Promise<HTMLElement> {
  const value = {
    session: { username: 'a', role: 'candidate' } as AuthUser,
    path: '/app/account/data',
    search: '',
    match: null,
    consultantRoute: null,
    navigate: vi.fn(),
    signOut: async () => undefined,
    theme: 'light' as const,
    setTheme: vi.fn(),
  };
  view = mount(
    <ShellProvider value={value}>
      <DataScreen node={nodeByCode('n05')!} />
    </ShellProvider>,
  );
  await settle();
  return view.container;
}

const button = (root: ParentNode, text: string) =>
  [...root.querySelectorAll('button')].find((item) => item.textContent?.trim() === text) ?? null;
const renew = (root: ParentNode) => button(root, 'Обновить согласие');

beforeEach(() => {
  vi.clearAllMocks();
  phone.on = false;
  api.grant.mockResolvedValue(undefined);
});
afterEach(() => {
  view?.unmount();
  view = null;
});

describe('«Обновить согласие» в строке «Отклики»', () => {
  it.each([
    ['не дано', []],
    ['v1.3', accepted('v1.3')],
    ['v1.3, а следом v1.2 из старого приложения', accepted('v1.3', 'v1.2')],
    ['v1.1 отозвана', revoked('v1.1')],
    ['v1.2 отозвана', revoked('v1.2')],
    ['редакция новее этой страницы', accepted('v9.9')],
  ])('кнопки нет: %s', async (_name, consents) => {
    api.consents.mockResolvedValue(consents);
    expect(renew(await open())).toBeNull();
  });

  it.each([
    ['на 1440 слева от переключателя', false, '.set-r'],
    ['на 390 под описанием', true, '.set-l'],
  ])('принята v1.2: одна кнопка %s', async (_name, mobile, place) => {
    phone.on = mobile;
    api.consents.mockResolvedValue(accepted('v1.2'));
    const root = await open();
    expect(renew(root)!.parentElement!.matches(place)).toBe(true);
    expect(root.querySelectorAll('.set-renew')).toHaveLength(1);
  });

  it.each(['v1.0', 'v1.1', 'v1.2'])('действует %s: согласие можно обновить', async (version) => {
    api.consents.mockResolvedValue(accepted(version));
    expect(renew(await open())).not.toBeNull();
  });

  it('согласие после отзыва даётся переключателем и обновлением не считается', async () => {
    api.consents.mockResolvedValue(revoked('v1.1'));
    const root = await open();
    act(() => click(root.querySelector('[role="switch"][aria-label="Отклики"]')));
    act(() => click(button(document.querySelector('.pf-dialog')!, 'Дать согласие')));
    await settle();
    expect(api.grant).toHaveBeenCalledExactlyOnceWith(
      'actions_on_behalf',
      'actions_on_behalf-v1.3',
      { renew: false },
    );
  });

  it('новое согласие только после текста; прежнее не отзывается, автоотклики идут, кнопка исчезает', async () => {
    api.consents.mockResolvedValue(accepted('v1.2'));
    const root = await open();
    act(() => click(renew(root)));
    const dialog = document.querySelector('.pf-dialog')!;
    expect(dialog.textContent).toContain('согласие с политикой конфиденциальности работодателя');
    expect(api.grant).not.toHaveBeenCalled();

    api.consents.mockResolvedValue(accepted('v1.2', 'v1.3'));
    act(() => click(button(dialog, 'Дать согласие')));
    await settle();
    await settle();
    expect(api.grant).toHaveBeenCalledExactlyOnceWith(
      'actions_on_behalf',
      'actions_on_behalf-v1.3',
      { renew: true },
    );
    expect(api.revoke).not.toHaveBeenCalled();
    expect(api.pause).not.toHaveBeenCalled();
    expect(document.querySelector('.pf-dialog')).toBeNull();
    expect(renew(root)).toBeNull();
  });

  it('«Отмена» и сбой ничего не меняют', async () => {
    api.consents.mockResolvedValue(accepted('v1.2'));
    const root = await open();
    act(() => click(renew(root)));
    act(() => click(button(document.querySelector('.pf-dialog')!, 'Отмена')));
    expect(api.grant).not.toHaveBeenCalled();

    api.grant.mockRejectedValue(new Error('сеть'));
    act(() => click(renew(root)));
    act(() => click(button(document.querySelector('.pf-dialog')!, 'Дать согласие')));
    await settle();
    expect(document.querySelector('.pf-dialog')!.textContent).toContain('Согласие не сохранилось');
    expect(renew(root)).not.toBeNull();
  });
});
