import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const desktop = vi.hoisted(() => ({ openAtsForm: vi.fn(), closeAtsForm: vi.fn() }));
const consents = vi.hoisted(() => ({ getAccountCapabilityConsents: vi.fn() }));
vi.mock('./atsDesktop', () => desktop);
vi.mock('../../../account/accountCapabilityConsentApi', () => consents);
const loadAtsResume = vi.hoisted(() => vi.fn());
vi.mock('./atsFacts', () => ({ loadAtsFacts: async () => ({}), loadAtsResume }));

const {
  closeCandidateWindow,
  inCandidateWindow,
  inWindow,
  isCandidateWindow,
  openForm,
  releaseCandidateWindow,
  sendSession,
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
  consents.getAccountCapabilityConsents.mockReset().mockResolvedValue([]);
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

describe('B922: галочку политики ставит только поручение, которое её называет', () => {
  const policy = {
    ...NAME,
    key: 'id:policy',
    label: 'I accept the privacy policy',
    kind: 'checkbox',
  };
  const mixed = {
    ...policy,
    key: 'id:mixed',
    label: 'I accept the Privacy Policy and Terms of Use',
  };
  const marks = async () => {
    const form = { fields: [NAME, policy, mixed], step: 'submit' };
    desktop.openAtsForm.mockResolvedValue({ ...READY, form });
    const opened = await openForm('v1', ADDRESS, 'Acme');
    if (opened.kind !== 'form') throw new Error(opened.kind);
    return opened.form.page.flatMap((field) => (field.isPolicyMandated ? [field.key] : []));
  };
  const accepted = (versionId: string, revokedAt: string | null = null) =>
    consents.getAccountCapabilityConsents.mockResolvedValue([{ versionId, revokedAt }]);

  it('v1.3 — отмечена только галочка о политике, составная остаётся кандидату', async () => {
    accepted('actions_on_behalf-v1.3');
    expect(await marks()).toEqual(['id:policy']);
  });

  it.each([
    ['actions_on_behalf-v1.2', null],
    ['actions_on_behalf-v1.3', '2026-12-24T10:00:00.000Z'],
  ])('%s, отзыв %s — не отмечена', async (version, revokedAt) => {
    accepted(version, revokedAt);
    expect(await marks()).toEqual([]);
  });

  it('согласия не прочитаны — форма открывается, галочка за кандидатом', async () => {
    consents.getAccountCapabilityConsents.mockRejectedValue(new Error('сеть'));
    expect(await marks()).toEqual([]);
  });
});

it('B922: одобренное резюме не прочиталось — форма сайта не заполняется и не отправляется', async () => {
  loadAtsResume.mockRejectedValue(new Error('404'));
  const deps = new Proxy({}, { get: () => () => expect.unreachable('форма тронута') }) as never;
  const resume = { kind: 'master', versionId: null, documentId: 'd', snapshotAt: '' } as const;
  const form = { ...READY.form, adapter: 'teamtailor' } as never;
  await expect(
    sendSession(
      { form, facts: { fullName: 'Мила Пример' } } as never,
      {
        vacancyId: 'v1',
        employer: 'Acme',
        approved: { applicationId: 'a', resume },
        letterText: '',
        draft: {},
      },
      deps,
    ),
  ).rejects.toThrow('404');
  expect(loadAtsResume).toHaveBeenCalledWith('v1', resume, 'Мила Пример');
});
