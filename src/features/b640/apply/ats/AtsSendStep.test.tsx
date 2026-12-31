// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../../kit/testDom';
import type { QuestionnaireState } from '../FormStep';
import { CAPABILITY_CONSENT_CURRENT_VERSION } from '../../../legal/capabilityConsents';

const desktop = vi.hoisted(() => ({
  openAtsForm: vi.fn(),
  readAtsForm: vi.fn(),
  readAtsOptions: vi.fn(),
  nextAtsStep: vi.fn(),
  fillAtsForm: vi.fn(),
  submitAtsForm: vi.fn(),
  sendAtsCode: vi.fn(),
  readAtsAttempt: vi.fn(),
  readAtsOutcome: vi.fn(),
  showAtsForm: vi.fn(),
  releaseAtsAttempt: vi.fn(),
  closeAtsForm: vi.fn(),
}));
const journal = vi.hoisted(() => ({ record: vi.fn(), result: vi.fn() }));
const consents = vi.hoisted(() => ({
  getAccountCapabilityConsents: vi.fn(),
  grantAccountCapabilityConsent: vi.fn(),
}));
const facts = vi.hoisted(() => ({
  loadAtsFacts: vi.fn(),
  loadAtsResume: vi.fn(),
  loadAtsLetter: vi.fn(),
}));
const autoApply = vi.hoisted(() => ({ takeFromAutoApply: vi.fn(), settleByHand: vi.fn() }));
const shell = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock('../../shell/ShellContext', () => ({ useShell: () => shell }));
vi.mock('./atsDesktop', () => desktop);
vi.mock('./atsConsentJournal', () => ({ serverConsentJournal: journal }));
vi.mock('./atsFacts', () => facts);
vi.mock('../data/autoApplyApi', () => autoApply);
vi.mock('../../../account/accountCapabilityConsentApi', () => consents);
vi.mock('../../shell/Link', () => ({
  Link: ({ to, children }: { to: string; children: unknown }) => (
    <a href={to}>{children as never}</a>
  ),
}));

const { AtsSendStep } = await import('./AtsSendStep');
const { useAtsApply } = await import('./useAtsApply');
const { questionIdOf } = await import('./atsQuestions');

const HOST = 'jobs.lever.co';
const name = {
  key: 'id:name',
  label: 'Full name',
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
} as const;
const receipt = {
  outcome: 'confirmed',
  reason: null,
  host: HOST,
  path: '/thanks',
  pressedAtMs: new Date(2026, 10, 25, 14, 32).getTime(),
  fieldKeys: [],
  invalidKeys: [],
};
const granted = {
  versionId: CAPABILITY_CONSENT_CURRENT_VERSION.actions_on_behalf,
  revokedAt: null,
};
const address = { url: `https://${HOST}/acme/1/apply`, host: HOST };
const approved = {
  applicationId: 'a1',
  documentId: 'd1',
  approvedAt: '2026-11-20T10:00:00.000Z',
  status: 'approved',
  sent: false,
  resume: null,
} as const;
const onSent = vi.fn();
const onManual = vi.fn();
const onCheck = vi.fn();
const onAsk = vi.fn();
const onClosed = vi.fn();
let draft: Record<string, string> = {};

function Screen() {
  const apply = useAtsApply({
    vacancyId: 'v1',
    address,
    wanted: true,
    employer: 'Acme',
    approved,
    letterText: 'Здравствуйте!',
    questionnaire: { draft, takeAtsForm: async () => true } as unknown as QuestionnaireState,
    onSent,
    onAsk,
    onManual,
    onCheck,
    onClosed,
  });
  return (
    <AtsSendStep
      apply={apply}
      url={address.url}
      employer="Acme"
      applicationId="a1"
      approvedLabel="одобрено 20.11"
      letterText="Здравствуйте!"
      hasResume
      answered={1}
      onSent={onSent}
      onStep={() => undefined}
    />
  );
}

async function setValue(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  await act(async () => {
    set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

let view: Mounted | null = null;
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));
const text = () => document.body.textContent ?? '';
const button = (label: string) =>
  [...document.querySelectorAll('button')].find((item) => item.textContent?.trim() === label);
async function open() {
  view = await mount(<Screen />);
  await settle();
  await settle();
}
async function send() {
  await click(button('Отправить отклик')!);
  await settle();
  await settle();
}

beforeEach(() => {
  vi.resetAllMocks();
  draft = { [questionIdOf(name)]: 'Марина' };
  desktop.readAtsAttempt.mockResolvedValue(null);
  desktop.closeAtsForm.mockResolvedValue(null);
  desktop.readAtsOutcome.mockRejectedValue('form_not_open');
  desktop.showAtsForm.mockResolvedValue(true);
  desktop.openAtsForm.mockResolvedValue({
    state: 'ready',
    adapter: 'lever',
    host: HOST,
    form: { fields: [name], step: 'submit' },
  });
  desktop.fillAtsForm.mockResolvedValue({
    results: { 'id:name': 'set' },
    values: { 'id:name': 'Марина' },
  });
  desktop.submitAtsForm.mockResolvedValue(receipt);
  facts.loadAtsFacts.mockResolvedValue({});
  facts.loadAtsLetter.mockResolvedValue({ name: 'l.pdf', type: 'application/pdf', base64: 'AA==' });
  consents.getAccountCapabilityConsents.mockResolvedValue([granted]);
  onSent.mockResolvedValue(undefined);
});
afterEach(() => {
  view?.unmount();
  view = null;
});

describe('«Отправка» формы работодателя', () => {
  it('одно нажатие — одна отправка, квитанция с местом и временем', async () => {
    await open();
    expect(text()).toContain('Всё одобрено — можно отправлять');
    const press = button('Отправить отклик')!;
    await act(async () => {
      press.click();
      press.click();
    });
    await settle();
    await settle();
    expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    expect(text()).toContain(`Отправлено 25.11, 14:32 · ${HOST}`);
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(button('Отправить отклик')).toBeUndefined();
  });

  it('автоотклик на эту вакансию уже отправляется: кнопка формы не нажата', async () => {
    autoApply.takeFromAutoApply.mockRejectedValue(new Error('auto_apply_running'));
    await open();
    await send();
    expect(autoApply.takeFromAutoApply).toHaveBeenCalledWith('v1', false);
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    expect(onSent).not.toHaveBeenCalled();
  });

  it('отклик мог уйти с другого компьютера: повтор только после «Не ушёл»', async () => {
    autoApply.takeFromAutoApply.mockResolvedValueOnce('unknown').mockResolvedValue('taken');
    await open();
    await send();
    expect(text()).toContain('Отклик не подтверждён');
    expect(desktop.fillAtsForm).not.toHaveBeenCalled();
    expect(autoApply.settleByHand).not.toHaveBeenCalled();
    for (const label of ['Отправить снова', 'Не ушёл'])
      await act(async () => button(label)!.click());
    await settle();
    expect(desktop.releaseAtsAttempt).not.toHaveBeenCalled();
    await send();
    expect(autoApply.takeFromAutoApply).toHaveBeenLastCalledWith('v1', true);
    expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    expect(autoApply.settleByHand).toHaveBeenCalledWith('v1', true);
  });

  it('отклик уже ушёл с другого компьютера: он отправлен, повтора нет', async () => {
    autoApply.takeFromAutoApply.mockResolvedValue('sent');
    await open();
    await send();
    expect(text()).toContain(`Отправлено · ${HOST}`);
    expect(button('Отправить снова')).toBeUndefined();
    expect(desktop.fillAtsForm).not.toHaveBeenCalled();
    expect(onSent).toHaveBeenCalledTimes(1);
  });

  it('без подтверждения — честный итог, второго нажатия нет', async () => {
    desktop.submitAtsForm.mockResolvedValue({ ...receipt, outcome: 'unconfirmed' });
    await open();
    await send();
    expect(text()).toContain(`${HOST} не подтвердил отклик. Проверьте его на ${HOST}.`);
    expect(button('Отправить отклик')).toBeUndefined();
    expect(onSent).not.toHaveBeenCalled();
    expect(onManual).not.toHaveBeenCalled();
  });

  const code = { ...receipt, outcome: 'code' } as const;
  const past = {
    id: 'x',
    vacancyId: 'v1',
    entryUrl: address.url,
    startedAtMs: 1,
    consentIds: ['c1'],
  };

  const CODE = 'aB3dE9x0';
  const field = () => document.querySelector<HTMLInputElement>('.ap-code input');
  async function asked() {
    desktop.submitAtsForm.mockResolvedValue(code);
    desktop.readAtsOutcome.mockResolvedValue(code);
    await open();
    await send();
  }
  async function enter(value = CODE) {
    await setValue(field()!, value);
    await send();
  }

  it('код на почте: вводится в приложении, подтверждение даёт квитанцию', async () => {
    await asked();
    expect(text()).toContain('На почту пришёл код');
    expect(document.activeElement).toBe(field());
    expect(field()!.labels?.[0]?.textContent).toBe('Код');
    expect(button('Ввести код')).toBeUndefined();
    expect(button('Открыть форму')).toBeUndefined();
    expect(button('Отправить отклик')!.disabled).toBe(true);
    expect(journal.result).not.toHaveBeenCalled();
    const logs = (['log', 'warn', 'error', 'info', 'debug'] as const).map((name) =>
      vi.spyOn(console, name).mockImplementation(() => undefined),
    );
    desktop.readAtsAttempt.mockResolvedValue({ ...past, result: 'sent' });
    desktop.sendAtsCode.mockResolvedValue(receipt);
    await enter(' aB3d-E9x0\n');
    expect(desktop.sendAtsCode).toHaveBeenCalledWith('v1', CODE);
    expect(text()).toContain(`Отправлено 25.11, 14:32 · ${HOST}`);
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(journal.result).toHaveBeenCalledWith('c1', 'sent');
    expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    expect(desktop.showAtsForm).not.toHaveBeenCalled();
    const spoken = JSON.stringify([
      ...logs.flatMap((log) => log.mock.calls),
      ...journal.record.mock.calls,
      ...journal.result.mock.calls,
      ...onSent.mock.calls,
      Object.entries(localStorage),
      Object.entries(sessionStorage),
    ]);
    expect(spoken).not.toContain(CODE);
    expect(document.body.innerHTML).not.toContain(CODE);
    logs.forEach((log) => log.mockRestore());
  });

  it('двойное нажатие — код уходит один раз', async () => {
    await asked();
    let answer = (_: unknown) => undefined as void;
    desktop.sendAtsCode.mockReturnValue(new Promise((done) => (answer = done)));
    await setValue(field()!, CODE);
    const press = button('Отправить отклик')!;
    await act(async () => {
      press.click();
      press.click();
    });
    await click(button('Отправить отклик')!);
    expect(desktop.sendAtsCode).toHaveBeenCalledTimes(1);
    expect(text()).toContain(`Ждём ответа ${HOST}`);
    await act(async () => answer(receipt));
    await settle();
    expect(onSent).toHaveBeenCalledTimes(1);
  });

  it('неверный код: ошибка у поля, ввод снова без нового отклика', async () => {
    await asked();
    desktop.sendAtsCode.mockResolvedValueOnce({ ...code, reason: 'code_wrong' });
    await enter();
    expect(field()!.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(field()!.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Неверный код',
    );
    expect(document.activeElement).toBe(field());
    desktop.sendAtsCode.mockResolvedValueOnce(receipt);
    await enter('zzzz1111');
    expect(text()).toContain('Отправлено');
    expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    expect(desktop.sendAtsCode).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['истёк', { ...receipt, outcome: 'unconfirmed', reason: 'code_expired' }],
    ['окно закрыто', null],
  ])('код %s: «Отправить снова» с подтверждением', async (_, answer) => {
    await asked();
    if (answer) desktop.sendAtsCode.mockResolvedValue(answer);
    else desktop.sendAtsCode.mockRejectedValue('form_not_open');
    desktop.readAtsOutcome.mockRejectedValue('form_not_open');
    await enter();
    await settle();
    expect(field()).toBeNull();
    expect(button('Отправить снова')).toBeDefined();
    expect(button('Открыть форму')).toBeUndefined();
    expect(desktop.releaseAtsAttempt).not.toHaveBeenCalled();
  });

  it('нет ответа на код: «не подтверждён», без повтора', async () => {
    await asked();
    desktop.sendAtsCode.mockResolvedValue({ ...receipt, outcome: 'unconfirmed' });
    await enter();
    expect(text()).toContain('не подтвердил отклик');
    expect(button('Открыть форму')).toBeDefined();
    expect(desktop.sendAtsCode).toHaveBeenCalledTimes(1);
  });

  it('кнопка формы не нажата: ошибка у поля', async () => {
    await asked();
    desktop.sendAtsCode.mockResolvedValue({
      ...receipt,
      outcome: 'not_submitted',
      reason: 'submit_disabled',
      pressedAtMs: null,
    });
    await enter();
    expect(text()).toContain('Код не отправлен. Повторите.');
  });

  it('код ещё не введён: уход с экрана окно не закрывает, возврат его находит', async () => {
    desktop.submitAtsForm.mockResolvedValue(code);
    desktop.readAtsOutcome.mockResolvedValue(code);
    await open();
    await send();
    view?.unmount();
    expect(desktop.closeAtsForm).not.toHaveBeenCalled();
    desktop.readAtsAttempt.mockResolvedValue({ ...past, result: 'failed' });
    await open();
    expect(field()).not.toBeNull();
    expect(desktop.openAtsForm).toHaveBeenCalledTimes(1);
    expect(journal.result).not.toHaveBeenCalled();
  });

  it('окно с кодом потеряно: заново — только если кандидат форму не открывал', async () => {
    desktop.readAtsAttempt.mockResolvedValue({ ...past, result: 'failed' });
    await open();
    expect(button('Отправить отклик')).toBeDefined();
    view?.unmount();
    desktop.readAtsAttempt.mockResolvedValue({ ...past, result: 'unconfirmed' });
    await open();
    expect(text()).toContain('не подтвердил отклик');
    expect(button('Отправить отклик')).toBeUndefined();
    expect(button('Открыть форму')).toBeUndefined();
    expect(onSent).not.toHaveBeenCalled();
  });

  it('«Отправить снова» — только после подтверждения, одно новое нажатие', async () => {
    const held = { ...past, result: 'unconfirmed' };
    desktop.readAtsAttempt.mockResolvedValue(held);
    desktop.releaseAtsAttempt.mockImplementation(async () => {
      desktop.readAtsAttempt.mockResolvedValue({ ...held, releasedAtMs: 5 });
    });
    await open();
    await click(button('Отправить снова')!);
    await click(button('Отмена')!);
    expect(desktop.releaseAtsAttempt).not.toHaveBeenCalled();
    expect(desktop.openAtsForm).not.toHaveBeenCalled();
    await click(button('Отправить снова')!);
    await click(button('Не ушёл')!);
    await settle();
    await settle();
    expect(desktop.releaseAtsAttempt).toHaveBeenCalledTimes(1);
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    await send();
    expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
  });

  describe('390: «Отправить снова» на экране кода', () => {
    const real = window.matchMedia;
    beforeEach(() => {
      window.matchMedia = ((query: string) => ({
        matches: true,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })) as unknown as typeof window.matchMedia;
    });
    afterEach(() => {
      window.matchMedia = real;
    });
    const held = { ...past, result: 'failed' };
    /** Как в приложении: закрытое окно не читается, пока форму не открыли заново. */
    function closable() {
      desktop.closeAtsForm.mockImplementation(async () => {
        desktop.readAtsOutcome.mockRejectedValue('form_not_open');
      });
      desktop.releaseAtsAttempt.mockImplementation(async () => {
        desktop.readAtsAttempt.mockResolvedValue({ ...held, releasedAtMs: 5 });
      });
    }
    async function again() {
      await click(button('Отправить снова')!);
      await settle();
      await settle();
    }

    it('«Не ушёл» виден сразу: попытка снята, уход к откликам, ничего не отправлено', async () => {
      await asked();
      desktop.readAtsAttempt.mockResolvedValue(held);
      closable();
      await click(button('Не ушёл')!);
      await settle();
      expect(desktop.releaseAtsAttempt).toHaveBeenCalledTimes(1);
      expect(shell.navigate).toHaveBeenCalledWith('/app/responses');
      expect(desktop.openAtsForm).toHaveBeenCalledTimes(1);
      expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    });

    it('окно закрыто до отмены попытки; отправка только новым нажатием', async () => {
      await asked();
      desktop.readAtsAttempt.mockResolvedValue(held);
      closable();
      await again();
      expect(desktop.closeAtsForm.mock.invocationCallOrder[0]).toBeLessThan(
        desktop.releaseAtsAttempt.mock.invocationCallOrder[0]!,
      );
      expect(desktop.openAtsForm).toHaveBeenCalledTimes(2);
      expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
      expect(desktop.sendAtsCode).not.toHaveBeenCalled();
      expect(field()).toBeNull();
      expect(button('Отправить отклик')).toBeDefined();
    });

    it('в окне отклик уже подтверждён: попытка не отменяется, второй отправки нет', async () => {
      await asked();
      closable();
      desktop.readAtsAttempt.mockResolvedValue({ ...past, result: 'sent' });
      desktop.readAtsOutcome.mockResolvedValue(receipt);
      await again();
      expect(desktop.releaseAtsAttempt).not.toHaveBeenCalled();
      expect(desktop.openAtsForm).toHaveBeenCalledTimes(1);
      expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
      expect(text()).toContain('Отправлено');
    });

    it('окно не прочиталось: ничего не закрывается и не отменяется', async () => {
      await asked();
      desktop.readAtsOutcome.mockRejectedValue('window_busy');
      await again();
      expect(desktop.closeAtsForm).not.toHaveBeenCalled();
      expect(desktop.releaseAtsAttempt).not.toHaveBeenCalled();
      expect(text()).toContain('Не получилось. Повторите.');
    });
  });

  it('отправленный отклик снова не отправить', async () => {
    desktop.readAtsAttempt.mockResolvedValue({ ...past, result: 'sent', releasedAtMs: 5 });
    await open();
    expect(text()).toContain('Отправлено');
    expect(button('Отправить снова')).toBeUndefined();
    expect(button('Отправить отклик')).toBeUndefined();
  });

  describe('B922: письмо и проверка', () => {
    const part = () =>
      [...document.querySelectorAll('.ap-parts > li')].find((row) =>
        row.textContent?.includes('Письмо ·'),
      );
    const NO_PLACE = `На ${HOST} нет поля для письма, отклик уйдёт без него`;
    const letter = {
      ...name,
      key: 'id:cl',
      label: 'Cover Letter',
      kind: 'textarea',
      required: false,
    };
    const opened = (fields: readonly unknown[], step = 'submit') =>
      desktop.openAtsForm.mockResolvedValue({
        ...{ state: 'ready', adapter: 'lever', host: HOST },
        form: { fields, step },
      });

    it('в форме есть место для письма: письмо готово', async () => {
      opened([name, letter]);
      await open();
      expect(part()?.textContent).toContain('готово');
      expect(text()).not.toContain('нет поля для письма');
    });

    it('места для письма нет: об этом сказано до нажатия, «готово» нет', async () => {
      await open();
      expect(part()?.textContent).not.toContain('готово');
      expect(text()).toContain(NO_PLACE);
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    });

    it('поля для резюме нет (Breezy прячет его): об этом сказано, «готово» нет', async () => {
      const resume = () =>
        [...document.querySelectorAll('.ap-parts > li')].find((row) =>
          row.textContent?.includes('Резюме'),
        );
      const NO_RESUME = `На ${HOST} нет поля для резюме, отклик уйдёт без него`;
      await open();
      expect(resume()?.textContent).not.toContain('готово');
      expect(text()).toContain(NO_RESUME);
      view?.unmount();
      opened([name, { ...name, key: 'id:cv', label: 'Resume', kind: 'file' }]);
      await open();
      expect(resume()?.textContent).toContain('готово');
      expect(text()).not.toContain('нет поля для резюме');
    });

    it('впереди ещё страницы: о письме пока ничего не обещаем', async () => {
      opened([name], 'next');
      await open();
      expect(part()?.textContent).not.toContain('готово');
      expect(text()).not.toContain('нет поля для письма');
    });

    it('страницы пройдены, места для письма нет: первое нажатие предупреждает, второе отправляет', async () => {
      opened([name], 'next');
      const last = { ...name, key: 'id:last', required: false };
      desktop.nextAtsStep.mockResolvedValue({
        ...{ state: 'moved', reason: null, invalidKeys: [] },
        form: {
          ...{ state: 'ready', adapter: 'lever', host: HOST },
          form: { fields: [last], step: 'submit' },
        },
      });
      await open();
      desktop.fillAtsForm.mockImplementation(async (_: string, entries: { key: string }[]) => ({
        results: Object.fromEntries(entries.map(({ key }) => [key, 'set'])),
        values: Object.fromEntries(entries.map(({ key }) => [key, 'Марина'])),
      }));
      await send();
      expect(text()).toContain(NO_PLACE);
      expect(desktop.submitAtsForm).not.toHaveBeenCalled();
      await send();
      expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
    });

    it('сайт просит проверку: окно с заполненной формой открыто сразу', async () => {
      desktop.submitAtsForm.mockResolvedValue({ ...receipt, outcome: 'captcha' });
      desktop.readAtsOutcome.mockResolvedValue({ ...receipt, outcome: 'captcha' });
      await open();
      await send();
      expect(desktop.showAtsForm).toHaveBeenCalledExactlyOnceWith('v1');
      expect(text()).toContain('Пройдите проверку');
      expect(text()).toContain(
        'Форма заполнена. Откройте её, пройдите проверку и отправьте отклик.',
      );
      expect(button('Отправить отклик')).toBeUndefined();
    });
  });

  it.each(['unconfirmed', 'captcha'] as const)(
    '%s при живом окне: «Открыть форму»',
    async (outcome) => {
      desktop.submitAtsForm.mockResolvedValue({ ...receipt, outcome });
      desktop.readAtsOutcome.mockResolvedValue({ ...receipt, outcome });
      await open();
      await send();
      desktop.showAtsForm.mockClear();
      await click(button('Открыть форму')!);
      expect(desktop.showAtsForm).toHaveBeenCalledTimes(1);
      desktop.showAtsForm.mockResolvedValue(false);
      await click(button('Открыть форму')!);
      await settle();
      expect(button('Открыть форму')).toBeUndefined();
      expect(text()).toContain('не подтвердил отклик');
    },
  );

  it('«Я уже откликнулся» после неподтверждённого: на экране итог отправленного', async () => {
    desktop.submitAtsForm.mockResolvedValue({ ...receipt, outcome: 'unconfirmed' });
    await open();
    await send();
    await click(button('Я уже откликнулся')!);
    await settle();
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(document.querySelector('h2')?.textContent).toBe('Отклик отправлен');
    expect(text()).toContain('Отклик отмечен как отправленный');
    expect(text()).not.toContain('подтвер');
  });

  it('кнопка не нажата: причина на «Отправке», повтор на месте, в очередь не уходит', async () => {
    desktop.submitAtsForm.mockResolvedValue({
      ...receipt,
      outcome: 'not_submitted',
      reason: 'submit_ambiguous',
      pressedAtMs: null,
    });
    await open();
    await send();
    expect(text()).toContain(`кнопка отправки на ${HOST} не сработала`);
    expect(button('Отправить отклик')).toBeDefined();
    expect(onManual).not.toHaveBeenCalled();
    expect(onSent).not.toHaveBeenCalled();
  });

  it('прежнее нажатие без итога: форма не открывается заново', async () => {
    desktop.readAtsAttempt.mockResolvedValue({
      id: 'x',
      vacancyId: 'v1',
      entryUrl: address.url,
      startedAtMs: 1,
      consentIds: [],
      result: null,
    });
    await open();
    expect(text()).toContain('не подтвердил отклик');
    expect(desktop.openAtsForm).not.toHaveBeenCalled();
  });

  it('поручение спрашивают один раз, отклик уходит сразу после согласия', async () => {
    consents.getAccountCapabilityConsents.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
    await open();
    await send();
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
    const dialog = document.querySelector('[role="dialog"]')!;
    const grant = [...dialog.querySelectorAll('button')].find((item) =>
      item.classList.contains('is-primary'),
    )!;
    await click(grant);
    await settle();
    await settle();
    await settle();
    expect(consents.grantAccountCapabilityConsent).toHaveBeenCalledTimes(1);
    expect(desktop.submitAtsForm).toHaveBeenCalledTimes(1);
  });

  it('пропущенный вопрос ведёт в «Анкету»', async () => {
    draft = {};
    await open();
    expect(button('Ответить · 1 вопрос')).toBeDefined();
    expect(button('Отправить отклик')).toBeUndefined();
  });

  it('капча при чтении и чужой адрес уводят в очередь', async () => {
    desktop.openAtsForm.mockRejectedValue('ats_unsupported');
    await open();
    expect(onManual).toHaveBeenCalledWith('other', HOST);
  });

  it('площадка ответила, что вакансия закрыта: отправить нельзя, в очередь отклик не встаёт', async () => {
    desktop.openAtsForm.mockResolvedValue({
      state: 'vacancy_closed',
      adapter: 'lever',
      host: HOST,
      form: null,
    });
    await open();
    expect(text()).toContain('Вакансия закрыта');
    expect(text()).toContain('Вакансию сняли, отправлять некуда');
    expect(button('Отправить отклик')).toBeUndefined();
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(onManual).not.toHaveBeenCalled();
  });

  it('форма не прочитана — «Повторить» читает её снова', async () => {
    desktop.openAtsForm.mockRejectedValueOnce(new Error('offline'));
    await open();
    expect(text()).toContain('Анкета не загрузилась');
    await click(button('Повторить')!);
    await settle();
    await settle();
    expect(text()).not.toContain('Анкета не загрузилась');
    expect(desktop.openAtsForm).toHaveBeenCalledTimes(2);
  });

  it('B979: сайт не открылся — текст, «Попробовать снова» и «Открыть вакансию», отклик на месте', async () => {
    desktop.openAtsForm.mockRejectedValueOnce('page_not_loaded');
    await open();
    expect(text()).toContain('Сайт работодателя не открылся из вашей сети. Отклик не отправлен.');
    expect(document.querySelector('a[aria-label="Открыть вакансию"]')?.getAttribute('href')).toBe(
      address.url,
    );
    expect(button('Отправить отклик')).toBeUndefined();
    expect(text()).not.toContain('можно отправлять');
    expect(text()).not.toContain('Анкета не загрузилась');
    expect(onClosed).not.toHaveBeenCalled();
    expect(onManual).not.toHaveBeenCalled();
    await click(button('Попробовать снова')!);
    await settle();
    await settle();
    expect(text()).not.toContain('Сайт работодателя не открылся');
    expect(button('Отправить отклик')).toBeDefined();
    expect(desktop.openAtsForm).toHaveBeenCalledTimes(2);
  });

  it('до нажатия видны работодатель, площадка и каждый ответ', async () => {
    await open();
    expect(text()).toContain('Acme');
    expect(text()).toContain(HOST);
    const row = document.querySelector('details .cb-item')!;
    expect(row.textContent).toBe('Full nameМарина');
    expect(desktop.submitAtsForm).not.toHaveBeenCalled();
  });

  it('проверка до нажатия: заполненное окно остаётся, отклик ждёт в очереди и отправляется кандидатом', async () => {
    const unpressed = { ...receipt, outcome: 'captcha' as const, pressedAtMs: null };
    desktop.submitAtsForm.mockResolvedValue(unpressed);
    desktop.readAtsOutcome.mockResolvedValue(unpressed);
    await open();
    await send();
    expect(text()).toContain('Пройдите проверку');
    expect(desktop.showAtsForm).toHaveBeenCalledWith('v1');
    expect(onCheck).toHaveBeenCalledWith(HOST);
    expect(onManual).not.toHaveBeenCalled();
    expect(autoApply.settleByHand).not.toHaveBeenCalledWith('v1', false);
    expect(onSent).not.toHaveBeenCalled();
  });

  it('проверка до нажатия, а окна уже нет: отклик не ушёл и стоит в очереди', async () => {
    desktop.submitAtsForm.mockResolvedValue({ ...receipt, outcome: 'captcha', pressedAtMs: null });
    await open();
    await send();
    expect(onManual).toHaveBeenCalledWith('captcha', HOST);
    expect(onCheck).not.toHaveBeenCalled();
    expect(autoApply.settleByHand).toHaveBeenCalledWith('v1', false);
    expect(desktop.showAtsForm).not.toHaveBeenCalled();
  });
});
