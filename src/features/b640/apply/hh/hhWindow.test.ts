import { beforeEach, describe, expect, it, vi } from 'vitest';

const session = vi.hoisted(() => ({
  inspectSessionPage: vi.fn(),
  isConnectorSessionOpen: vi.fn(),
  openConnectorSession: vi.fn(),
  readSessionPage: vi.fn(),
}));
vi.mock('../../../connections/connectorSession', () => session);

const { ensureHhWindow, ensureSettledHhWindow } = await import('./hhWindow');

const page = (over: Record<string, unknown>) => ({
  ready: true,
  url: 'https://hh.ru/applicant/resumes',
  signedInApplicant: true,
  login: false,
  otp: false,
  captcha: false,
  ...over,
});
const vpn = page({ url: 'https://hh.ru/vpncheeck', signedInApplicant: false, vpnCheck: true });

beforeEach(() => {
  vi.clearAllMocks();
  session.openConnectorSession.mockResolvedValue({ opened: true });
});

describe('B868: окно hh.ru и проверка VPN', () => {
  it('только что открытое окно показывает проверку — причина названа, а не «окно не загрузилось»', async () => {
    session.isConnectorSessionOpen.mockResolvedValue(false);
    session.inspectSessionPage.mockResolvedValue(vpn);
    await expect(ensureHhWindow()).rejects.toThrow('hh_vpn_check');
  });

  it('в открытом окне осталась прежняя проверка — страница грузится заново один раз', async () => {
    session.isConnectorSessionOpen.mockResolvedValue(true);
    session.inspectSessionPage.mockResolvedValueOnce(vpn).mockResolvedValue(page({}));
    session.readSessionPage.mockResolvedValue({ ok: true, url: 'https://hh.ru/applicant/resumes' });
    await expect(ensureSettledHhWindow()).resolves.toBe('ready');
    expect(session.readSessionPage).toHaveBeenCalledTimes(1);
  });

  it('проверка не прошла и на новой загрузке — отказ с тем же кодом', async () => {
    session.isConnectorSessionOpen.mockResolvedValue(true);
    session.inspectSessionPage.mockResolvedValue(vpn);
    session.readSessionPage.mockRejectedValue('hh_vpn_check');
    await expect(ensureSettledHhWindow()).rejects.toThrow('hh_vpn_check');
    expect(session.readSessionPage).toHaveBeenCalledTimes(1);
  });
});
