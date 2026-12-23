import { describe, expect, it, vi } from 'vitest';
import type { EasyApplyReport } from './easyApplyDesktop';
import { sendEasyApplyInBackground } from './easyApplyAuto';

const payload = { fields: [{ key: 'phone' as const, value: '+7' }], answers: [] };
const resume = { name: 'CV.pdf', type: 'application/pdf', base64: 'JVBERg==' };
const report = (outcome: EasyApplyReport['outcome'], failureCode: string | null = null, extra: Partial<EasyApplyReport> = {}) =>
  ({ outcome, failureCode, missing: 0, ...extra }) as EasyApplyReport;
const READY = report('ready', null, { resumeOurs: true });

const send = async (
  steps: readonly (EasyApplyReport | Error)[],
  maySend: () => Promise<boolean> = vi.fn(async () => true),
) => {
  const run = vi.fn();
  for (const step of steps) {
    if (step instanceof Error) run.mockRejectedValueOnce(step);
    else run.mockResolvedValueOnce(step);
  }
  const result = await sendEasyApplyInBackground({ jobId: '42', payload, resume, maySend }, run);
  return { result, run, maySend };
};

describe('B922: автоотклик Easy Apply', () => {
  it('заполняет форму и отправляет её же, окно на экран не выводит', async () => {
    const { result, run, maySend } = await send([READY, report('sent')]);
    expect(result).toEqual({ outcome: 'sent' });
    expect(maySend).toHaveBeenCalledTimes(2);
    expect(run.mock.calls).toEqual([
      ['42', { ...payload, background: true, resume, submit: false }],
      ['42', { ...payload, background: true, resume, submit: true }],
    ]);
  });

  it.each([
    [report('sent'), 'already_applied'],
    [report('needs_candidate'), 'questionnaire_required'],
    [report('failed', 'already_sent'), 'already_applied'],
    [report('failed', 'job_closed'), 'vacancy_closed'],
    [report('failed', 'signed_out'), 'not_signed_in'],
    [report('failed', 'captcha'), 'captcha'],
    [report('failed', 'form_timeout'), 'form_incomplete'],
    [report('failed', 'session_window_in_use'), 'apply_running'],
    [report('failed', 'linkedin_job_budget_exhausted'), 'not_started'],
    [new Error('нет приложения'), 'not_started'],
  ])('форма не готова (%j): не отправляет, причина %s', async (step, failureCode) => {
    const { result, run } = await send([step]);
    expect(result).toEqual({ outcome: 'failed', failureCode, submitted: false });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('форма взяла чужой файл резюме: не отправляет', async () => {
    const other = await send([report('ready', null, { resumeOurs: false })]);
    expect(other.result).toEqual({ outcome: 'failed', failureCode: 'resume_lost', submitted: false });
    expect(other.run).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['сервер отправку не разрешает', async () => false],
    ['сервер не ответил', async () => Promise.reject(new Error('сеть'))],
  ])('%s: форма не открыта, резюме не загружено', async (_name, maySend) => {
    const { result, run } = await send([READY], maySend);
    expect(result).toEqual({ outcome: 'failed', failureCode: 'not_started', submitted: false });
    expect(run).not.toHaveBeenCalled();
  });

  it.each([
    ['сервер отправку больше не разрешает', vi.fn(async () => false).mockResolvedValueOnce(true)],
    ['сервер не ответил', vi.fn(async () => true).mockResolvedValueOnce(true).mockRejectedValueOnce(new Error('сеть'))],
  ])('%s: форма заполнена, но не отправлена', async (_name, maySend) => {
    const { result, run } = await send([READY], maySend);
    expect(result).toEqual({ outcome: 'failed', failureCode: 'not_started', submitted: false });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it.each([
    [report('failed', 'form_timeout')],
    [report('failed', 'captcha')],
    [report('failed', 'no_confirmation')],
    [new Error('связь оборвалась')],
  ])('после «Submit application» без подтверждения (%j) исход неизвестен', async (step) => {
    const { result } = await send([READY, step]);
    expect(result).toEqual({ outcome: 'failed', failureCode: 'no_confirmation' });
  });

  it('форма изменилась или окно заняли до нажатия: точно не отправлено', async () => {
    expect((await send([READY, READY])).result).toEqual({ outcome: 'failed', failureCode: 'form_incomplete', submitted: false });
    expect((await send([READY, report('needs_candidate')])).result).toEqual({
      outcome: 'failed',
      failureCode: 'questionnaire_required',
      submitted: false,
    });
    expect((await send([READY, report('failed', 'session_window_in_use')])).result).toEqual({
      outcome: 'failed',
      failureCode: 'apply_running',
      submitted: false,
    });
  });
});
