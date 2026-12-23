import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const desktop = vi.hoisted(() => ({ openAtsForm: vi.fn(), closeAtsForm: vi.fn() }));
vi.mock('./atsDesktop', () => desktop);
vi.mock('./atsFacts', () => ({ loadAtsFacts: async () => ({}), loadAtsResume: vi.fn() }));

const {
  closeCandidateWindow,
  inCandidateWindow,
  inWindow,
  isCandidateWindow,
  openForm,
  releaseCandidateWindow,
} = await import('./atsSession');

const ADDRESS = { url: 'https://jobs.lever.co/acme/1/apply', host: 'jobs.lever.co' };
const NAME = {
  key: 'id:name',
  label: 'Full name',
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
};
const READY = {
  state: 'ready',
  adapter: 'lever',
  host: ADDRESS.host,
  form: { fields: [NAME], step: 'submit' },
};

/** Работа, которую закончит сам тест. */
function held() {
  let finish = () => undefined as void;
  const done = new Promise<void>((resolve) => {
    finish = resolve;
  });
  return { job: () => done, finish: () => finish() };
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  desktop.openAtsForm.mockReset().mockResolvedValue(READY);
  desktop.closeAtsForm.mockReset().mockResolvedValue(undefined);
});
afterEach(() => releaseCandidateWindow());

describe('B922: окно форм у кандидата и у автооткликов одно', () => {
  it('открытая форма держит окно за кандидатом', async () => {
    await openForm('v1', ADDRESS, 'Acme');
    expect(isCandidateWindow()).toBe(true);
  });

  it('форма не открылась или не для приложения: окно свободно', async () => {
    desktop.openAtsForm.mockRejectedValueOnce(new Error('сеть'));
    await expect(openForm('v1', ADDRESS, 'Acme')).rejects.toThrow();
    expect(isCandidateWindow()).toBe(false);
    desktop.openAtsForm.mockResolvedValueOnce({ ...READY, state: 'captcha' });
    await openForm('v1', ADDRESS, 'Acme');
    expect(isCandidateWindow()).toBe(false);
  });

  it('нажатие кандидата ждёт идущий автоотклик и не идёт вместе с ним', async () => {
    const auto = held();
    const running = inWindow(auto.job);
    const send = vi.fn(async () => 'ушло');
    const sent = inCandidateWindow(send);
    await settle();
    expect(send).not.toHaveBeenCalled();
    expect(isCandidateWindow()).toBe(true);
    auto.finish();
    await running;
    expect(await sent).toBe('ушло');
  });

  it('уход с экрана не закрывает форму идущего автоотклика', async () => {
    const auto = held();
    const running = inWindow(auto.job);
    const closed = closeCandidateWindow();
    await settle();
    expect(desktop.closeAtsForm).not.toHaveBeenCalled();
    auto.finish();
    await running;
    await closed;
    expect(desktop.closeAtsForm).toHaveBeenCalledTimes(1);
  });

  it('кандидат ушёл, пока форма открывалась: окно закрыто и свободно', async () => {
    const opened = openForm('v1', ADDRESS, 'Acme');
    const closed = closeCandidateWindow();
    await opened;
    await closed;
    expect(desktop.closeAtsForm).toHaveBeenCalledTimes(1);
    expect(isCandidateWindow()).toBe(false);
  });
});
