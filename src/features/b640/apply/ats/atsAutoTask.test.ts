import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SiteAutoApplyTask } from '../../../../../shared/autoApply';
import type { ApplicationQuestionnaire } from '../../../../../shared/applicationQuestionnaire';
import { OUTCOME_LOOKS, sendSiteTask, type SiteTaskSources } from './atsAutoTask';
import type { AtsRunDeps, AtsRunResult } from './atsRun';
import { questionIdOf } from './atsQuestions';
import {
  ATS_DEPS,
  isCandidateWindow,
  keepForCandidate,
  releaseCandidateWindow,
} from './atsSession';

const journal = vi.hoisted(() => ({ record: vi.fn(), result: vi.fn() }));
vi.mock('./atsConsentJournal', () => ({ serverConsentJournal: journal }));

const URL_ = 'https://jobs.lever.co/acme/1/apply';
const TASK: SiteAutoApplyTask = {
  taskId: 't1',
  platform: 'site',
  vacancyId: 'cluster-1',
  applicationId: 'card-1',
  url: URL_,
  company: 'Acme',
  letter: 'Здравствуйте!',
  resume: {
    kind: 'targeted',
    versionId: 'v1',
    documentId: 'd1',
    snapshotAt: '2026-12-22T10:00:00.000Z',
  },
};
const field = (key: string, label: string, kind = 'text') => ({
  key,
  label,
  kind,
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
});
const NAME = field('id:name', 'Full name');
const YEARS = field('id:years', 'Years of experience');
const SITE = field('id:site', 'Website');
const FACTS = { fullName: 'Марина', website: 'https://example.com' };
const FORM = {
  adapter: 'lever',
  host: 'jobs.lever.co',
  page: [NAME, YEARS, SITE],
  passed: [],
  step: 'submit',
  consents: [],
  recorded: [],
};
const OPENED = { kind: 'form', form: FORM, facts: FACTS } as never;
const SENT = { kind: 'sent', receipt: {} } as unknown as AtsRunResult;
const NOT_SENT = (failureCode: string) => ({ outcome: 'failed', failureCode, submitted: false });
const UNKNOWN = { outcome: 'failed', failureCode: 'no_confirmation' };
const yes = async () => true;
/** Что именно передано окну, эти проверки не смотрят. */
const STEP_CALL = ['cluster-1', {}] as const;
const SUBMIT_CALL = [...STEP_CALL, { id: 'a1', consentIds: [] }] as const;

type Script = (deps: AtsRunDeps) => Promise<AtsRunResult>;
/** Форма доходит до кнопки и нажимает её. */
const press =
  (result: AtsRunResult): Script =>
  async (deps) => {
    await deps.desktop.submitAtsForm(...SUBMIT_CALL);
    return result;
  };

function sources(script: Script = press(SENT), over: Partial<Omit<SiteTaskSources, 'send'>> = {}) {
  return {
    prior: vi.fn(async () => null),
    open: vi.fn(async () => OPENED),
    saveForm: vi.fn(
      async () =>
        ({ answers: [{ questionId: 'q', text: 'Да' }] }) as unknown as ApplicationQuestionnaire,
    ),
    send: vi.fn<SiteTaskSources['send']>(async (_opened, _input, deps) => script(deps!)),
    next: vi.fn(async () => ({ state: 'moved' }) as never),
    submit: vi.fn(async () => ({}) as never),
    outcome: vi.fn(async () => null),
    pause: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
    ...over,
  } satisfies SiteTaskSources;
}

beforeEach(() => {
  journal.record.mockReset().mockRejectedValue(new Error('сеть'));
  journal.result.mockReset().mockResolvedValue(undefined);
});
afterEach(() => releaseCandidateWindow());

describe('B922: автоотклик через форму работодателя', () => {
  it('отправляет письмо, контакты и резюме; прежние ответы и сайт кандидата сами не уходят', async () => {
    const from = sources();
    expect(await sendSiteTask(TASK, yes, from)).toEqual({ outcome: 'sent' });
    expect(from.open).toHaveBeenCalledWith(
      'cluster-1',
      { url: URL_, host: 'jobs.lever.co' },
      'Acme',
      true,
    );
    expect(from.send.mock.calls[0]![1]).toEqual({
      vacancyId: 'cluster-1',
      employer: 'Acme',
      approved: { applicationId: 'card-1', resume: TASK.resume },
      letterText: 'Здравствуйте!',
      draft: { [questionIdOf(NAME as never)]: 'Марина' },
      automatic: true,
    });
    expect(from.submit).toHaveBeenCalledTimes(1);
    expect(from.close).toHaveBeenCalledTimes(1);
  });

  it.each([true, undefined] as const)(
    'B1012: сверка письма доходит до формы: %s',
    async (isLetterFactual) => {
      const from = sources();
      await sendSiteTask(
        { ...TASK, ...(isLetterFactual ? { isLetterFactual } : {}) },
        async () => true,
        from,
      );
      expect((from.send.mock.calls[0]![1] as { isLetterFactual?: true }).isLetterFactual).toBe(
        isLetterFactual,
      );
    },
  );

  it('последняя проверка сервера не разрешила: кнопка не нажата', async () => {
    const from = sources();
    expect(await sendSiteTask(TASK, async () => false, from)).toEqual(NOT_SENT('not_started'));
    expect(from.submit).not.toHaveBeenCalled();
  });

  it('сервер не разрешил: форма не заполнена, резюме на сайт не загружено', async () => {
    const fill = vi.spyOn(ATS_DEPS.desktop, 'fillAtsForm');
    const from = sources(async (deps) => {
      await deps.desktop.fillAtsForm('cluster-1', []);
      return SENT;
    });
    expect(await sendSiteTask(TASK, async () => false, from)).toEqual(NOT_SENT('not_started'));
    expect(fill).not.toHaveBeenCalled();
  });

  it('согласие записано, но сервер отправку не разрешил: в журнале «не отправлен»', async () => {
    const from = sources(async (deps) => {
      await deps.desktop.submitAtsForm(...SUBMIT_CALL).catch(() => undefined);
      await deps.journal.result('c1', 'unconfirmed');
      return { kind: 'unconfirmed', host: 'x' };
    });
    expect(await sendSiteTask(TASK, async () => false, from)).toEqual(NOT_SENT('not_started'));
    expect(journal.result).toHaveBeenCalledWith('c1', 'failed');
  });

  it('последняя проверка не дошла до сервера: кнопка не нажата', async () => {
    const from = sources();
    expect(await sendSiteTask(TASK, async () => Promise.reject(new Error('сеть')), from)).toEqual(
      NOT_SENT('not_started'),
    );
    expect(from.submit).not.toHaveBeenCalled();
  });

  it.each<[string, AtsRunResult]>([
    ['подтверждения нет', { kind: 'unconfirmed', host: 'jobs.lever.co' }],
    ['сайт просит код из письма', { kind: 'code', host: 'jobs.lever.co' }],
    ['сайт просит проверку', { kind: 'captcha', host: 'jobs.lever.co' }],
    ['сбой после нажатия', { kind: 'failed' }],
  ])('после нажатия исход неизвестен: %s', async (_name, result) => {
    expect(await sendSiteTask(TASK, yes, sources(press(result)))).toEqual(UNKNOWN);
  });

  it('форма изменилась, и кнопка не нажата: отклик точно не ушёл', async () => {
    const receipt = { outcome: 'not_submitted', reason: 'form_changed', pressedAtMs: null };
    const script = press({ kind: 'failed' });
    expect(
      await sendSiteTask(
        TASK,
        yes,
        sources(script, { submit: vi.fn(async () => receipt as never) }),
      ),
    ).toEqual(NOT_SENT('form_not_filled'));
    const before = { ...receipt, reason: 'already_submitted' };
    const again = sources(press({ kind: 'unconfirmed', host: 'x' }), {
      submit: vi.fn(async () => before as never),
    });
    expect(await sendSiteTask(TASK, yes, again)).toEqual(UNKNOWN);
  });

  it('ошибка после нажатия остаётся неизвестным исходом', async () => {
    const from = sources(async (deps) => {
      await deps.desktop.submitAtsForm(...SUBMIT_CALL);
      throw new Error('окно закрылось');
    });
    expect(await sendSiteTask(TASK, yes, from)).toEqual(UNKNOWN);
  });

  describe('сайт промолчал сразу после нажатия', () => {
    const receipt = (outcome: string, pressedAtMs: number | null = null) =>
      ({ outcome, reason: null, pressedAtMs, host: 'jobs.lever.co' }) as never;
    const SILENT = receipt('unconfirmed', 5);
    /** Исход по квитанции, которую вернуло окно. */
    const byReceipt: Script = async (deps) => {
      const seen = await deps.desktop.submitAtsForm(...SUBMIT_CALL);
      return seen?.outcome === 'confirmed'
        ? SENT
        : ({ kind: 'unconfirmed', host: 'x' } as AtsRunResult);
    };
    const silent = (outcome: SiteTaskSources['outcome']) =>
      sources(byReceipt, { submit: vi.fn(async () => SILENT), outcome });

    it('окно не закрывается, пока не видна благодарность; кнопка нажата один раз', async () => {
      const s = silent(
        vi
          .fn(async () => receipt('confirmed'))
          .mockResolvedValueOnce(SILENT)
          .mockResolvedValueOnce(SILENT) as never,
      );
      expect(await sendSiteTask(TASK, yes, s)).toEqual({ outcome: 'sent' });
      expect(s.outcome).toHaveBeenCalledTimes(3);
      expect(s.submit).toHaveBeenCalledOnce();
      expect(vi.mocked(s.close).mock.invocationCallOrder[0]).toBeGreaterThan(
        vi.mocked(s.outcome).mock.invocationCallOrder[2]!,
      );
    });

    it('ответа так и нет: ожидание кончается, исход неизвестен', async () => {
      const s = silent(vi.fn(async () => SILENT));
      expect(await sendSiteTask(TASK, yes, s)).toEqual(UNKNOWN);
      expect(s.outcome).toHaveBeenCalledTimes(OUTCOME_LOOKS);
      expect(s.close).toHaveBeenCalledOnce();
    });

    it('ошибка, увиденная позже, не превращает отклик в «не отправлен»', async () => {
      const s = silent(vi.fn(async () => receipt('rejected')));
      expect(await sendSiteTask(TASK, yes, s)).toEqual(UNKNOWN);
      expect(s.outcome).toHaveBeenCalledOnce();
    });
  });

  it('сайт сразу вернул форму с ошибкой: отклик не отправлен', async () => {
    const s = sources(press({ kind: 'refused', host: 'jobs.lever.co' } as AtsRunResult));
    expect(await sendSiteTask(TASK, yes, s)).toEqual(NOT_SENT('form_rejected'));
  });

  it('код из письма ждёт кандидата: окно остаётся открытым', async () => {
    const from = sources(press({ kind: 'code', host: 'jobs.lever.co' }));
    await sendSiteTask(TASK, yes, from);
    expect(from.close).not.toHaveBeenCalled();
    expect(isCandidateWindow()).toBe(true);
  });

  it.each<[string, Script, string]>([
    [
      'форме нужно согласие, которое даёт кандидат',
      async () => ({ kind: 'manual', reason: 'other', host: 'x', consent: true }),
      'consent_required',
    ],
    [
      'согласие не записалось в журнал',
      async (deps) => {
        await deps.journal.record({} as never).catch(() => undefined);
        return { kind: 'failed' };
      },
      'not_started',
    ],
    [
      'работодатель спрашивает новое',
      async () => ({ kind: 'ask', form: FORM as never }),
      'questionnaire_required',
    ],
    [
      'форме не хватает ответов из «Настроить»',
      async () => ({ kind: 'ask', form: FORM as never, waitsForAnswers: true }),
      'form_answers_needed',
    ],
    [
      'капча до отправки',
      async () => ({ kind: 'manual', reason: 'captcha', host: 'x' }),
      'form_captcha',
    ],
    [
      'нужен вход',
      async () => ({ kind: 'manual', reason: 'account_required', host: 'x' }),
      'form_account_required',
    ],
    [
      'вакансия закрыта',
      async () => ({ kind: 'manual', reason: 'other', host: 'x', closed: true }),
      'vacancy_closed',
    ],
    [
      'незнакомая страница',
      async () => ({ kind: 'manual', reason: 'other', host: 'x' }),
      'form_unknown',
    ],
    [
      'форма не взяла файл',
      async () => ({ kind: 'failed', rejected: 'resume' }),
      'form_not_filled',
    ],
  ])('до нажатия точно не ушёл: %s', async (_name, script, code) => {
    const from = sources(script);
    expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT(code));
    expect(from.submit).not.toHaveBeenCalled();
  });

  it('поле, появившееся после заполнения, встаёт в «Анкету»', async () => {
    const extra = field('id:details', 'Additional Details');
    const grown = { ...FORM, page: [...FORM.page, extra] };
    const from = sources(async () => ({ kind: 'ask', form: grown as never }));
    expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('questionnaire_required'));
    const saved = vi.mocked(from.saveForm).mock.calls as unknown as [
      string,
      { questions: { text: string }[] },
    ][];
    expect(saved.at(-1)![1].questions.map(({ text }) => text)).toContain('Additional Details');
  });

  describe('анкета на несколько страниц', () => {
    const turn: Script = async (deps) => {
      await deps.desktop.nextAtsStep(...STEP_CALL);
      return press(SENT)(deps);
    };
    /** Сервер разрешает первые `times` раз. */
    const allowedTimes = (times: number) => {
      let left = times;
      return async () => left-- > 0;
    };

    it('страницы проходятся, отправка одна', async () => {
      const from = sources(turn);
      expect(await sendSiteTask(TASK, yes, from)).toEqual({ outcome: 'sent' });
      expect(from.next).toHaveBeenCalledOnce();
      expect(from.submit).toHaveBeenCalledOnce();
    });

    it('сервер не разрешил: «Далее» не нажато, этот же отклик уйдёт позже', async () => {
      const from = sources(turn);
      expect(await sendSiteTask(TASK, async () => false, from)).toEqual(NOT_SENT('not_started'));
      expect(from.next).not.toHaveBeenCalled();
    });

    it('запрет после первой страницы: отклик не ушёл и сам не повторяется', async () => {
      const from = sources(turn);
      expect(await sendSiteTask(TASK, allowedTimes(1), from)).toEqual(NOT_SENT('form_not_filled'));
      expect(from.submit).not.toHaveBeenCalled();
    });

    it('обрыв на «Далее» — не отправка и не повод начать заново', async () => {
      const from = sources(turn, { next: vi.fn(async () => Promise.reject(new Error('окно'))) });
      expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('form_not_filled'));
      expect(from.next).toHaveBeenCalledOnce();
      expect(from.submit).not.toHaveBeenCalled();
    });

    it('ответов не хватило на второй странице: начатую форму заканчивает кандидат', async () => {
      const from = sources(async (deps) => {
        await deps.desktop.nextAtsStep(...STEP_CALL);
        return { kind: 'ask', form: FORM as never, waitsForAnswers: true };
      });
      expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('questionnaire_required'));
    });

    it('вопрос второй страницы встаёт в «Анкету» вместе с первой', async () => {
      const SECOND = field('id:second', 'Notice period');
      const later = { ...FORM, passed: FORM.page, page: [SECOND] };
      const from = sources(async (deps) => {
        await deps.desktop.nextAtsStep(...STEP_CALL);
        return { kind: 'ask', form: later as never };
      });
      expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('questionnaire_required'));
      const saved = vi.mocked(from.saveForm).mock.calls as unknown as [
        string,
        { questions: { text: string }[] },
      ][];
      expect(saved).toHaveLength(2);
      expect(saved[1]![1].questions.map(({ text }) => text)).toEqual([
        'Full name',
        'Years of experience',
        'Website',
        'Notice period',
      ]);
      expect(from.submit).not.toHaveBeenCalled();
    });
  });

  it('прежний отклик подтверждён: второй не уходит', async () => {
    const from = sources(undefined, { prior: vi.fn(async () => ({ kind: 'sent' }) as never) });
    expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('already_applied'));
    expect(from.open).not.toHaveBeenCalled();
  });

  it('прежнее нажатие без ответа: второго нет, проверяет кандидат', async () => {
    const from = sources(undefined, {
      prior: vi.fn(async () => ({ kind: 'unconfirmed', host: 'x' }) as never),
    });
    expect(await sendSiteTask(TASK, yes, from)).toEqual(UNKNOWN);
    expect(from.open).not.toHaveBeenCalled();
  });

  it('прежняя попытка не прочиталась: форма не открывается', async () => {
    const from = sources(undefined, {
      prior: vi.fn(async () => Promise.reject(new Error('диск'))),
    });
    expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('not_started'));
    expect(from.open).not.toHaveBeenCalled();
  });

  it('адрес не с узнанной площадки: форма не открывается', async () => {
    const from = sources();
    const task = { ...TASK, url: 'https://jobs.lever.co.example.test/acme/1/apply' };
    expect(await sendSiteTask(task, yes, from)).toEqual(NOT_SENT('form_not_opened'));
    expect(from.open).not.toHaveBeenCalled();
  });

  it('форма не открылась: отклик не ушёл', async () => {
    const from = sources(undefined, { open: vi.fn(async () => Promise.reject(new Error('сеть'))) });
    expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('form_not_opened'));
    expect(from.close).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['сайт не открылся', true, 'site_not_opened'],
    ['сети нет у самого компьютера', false, 'not_started'],
  ])('B979: %s — отклик не ушёл, окно закрыто', async (_name, isOnline, code) => {
    vi.stubGlobal('navigator', { onLine: isOnline });
    const from = sources(undefined, { open: vi.fn(async () => Promise.reject('page_not_loaded')) });
    expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT(code));
    expect(from.send).not.toHaveBeenCalled();
    expect(from.close).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('B1012: ответы из «Настроить» не прочитались — отклик уйдёт позже, кандидату не передаётся', async () => {
    const from = sources(undefined, {
      open: vi.fn(async () => Promise.reject(new Error('form_answers_unread'))),
    });
    expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('not_started'));
  });

  it('в окне форм кандидат: его форму автоотклик не трогает', async () => {
    keepForCandidate();
    const from = sources();
    expect(await sendSiteTask(TASK, yes, from)).toEqual(NOT_SENT('apply_running'));
    expect(from.open).not.toHaveBeenCalled();
    expect(from.close).not.toHaveBeenCalled();
  });

  it('второе задание ждёт, пока закончится первое', async () => {
    const order: string[] = [];
    const slow = sources(async (deps) => {
      order.push('первое началось');
      await new Promise((resolve) => setTimeout(resolve, 5));
      order.push('первое закончилось');
      return press(SENT)(deps);
    });
    const next = sources(async (deps) => {
      order.push('второе началось');
      return press(SENT)(deps);
    });
    await Promise.all([
      sendSiteTask(TASK, yes, slow),
      sendSiteTask({ ...TASK, taskId: 't2' }, yes, next),
    ]);
    expect(order).toEqual(['первое началось', 'первое закончилось', 'второе началось']);
  });
});
