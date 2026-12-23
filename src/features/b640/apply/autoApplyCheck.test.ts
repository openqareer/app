import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const bridge = vi.hoisted(() => ({ invokeDesktopCommand: vi.fn() }));
vi.mock('../../../services/desktop/desktopBridge', async (original) => ({ ...(await original<object>()), ...bridge }));
const vpnLine = vi.hoisted(() => ({ noteHhFailure: vi.fn() }));
vi.mock('../../connections/hhVpn', async (original) => ({ ...(await original<object>()), ...vpnLine }));

const { checkAutoApply } = await import('./autoApplyCheck');
type CheckSources = NonNullable<Parameters<typeof checkAutoApply>[1]>;

const HH = { taskId: 't1', platform: 'hh', postingId: '101', checkId: 'c1' } as const;
const LINKEDIN = { ...HH, platform: 'linkedin' } as const;
const list = (...ids: readonly number[]) =>
  `<main></main><template>${JSON.stringify({ applicantNegotiations: { topicList: ids.map((vacancyId) => ({ vacancyId })) } })}</template>`;

const sources = (code: string | null, page: string | null = list(7), over: Partial<CheckSources> = {}): CheckSources => ({
  hhWindow: async () => 'ready',
  hhVacancy: vi.fn(async () => code),
  hhResponses: vi.fn(async () => page),
  linkedinJob: vi.fn(async () => code),
  ...over,
});

describe('B922: проверка отклика на hh.ru', () => {
  it.each([
    ['страница показывает отклик', 'already_applied', list(7), { seen: 'sent' }],
    ['вакансия закрыта, отклик в списке', 'vacancy_closed', list(7, 101), { seen: 'sent' }],
    ['кнопка живая, но отклик в списке', 'can_open', list(101), { seen: 'sent' }],
    ['кнопка живая, в списке нет', 'can_open', list(7), { seen: 'not_sent' }],
    ['откликов ещё не было', 'can_open', list(), { seen: 'not_sent' }],
    ['кнопка живая, список не прочитан', 'can_open', null, { seen: 'unclear', failureCode: 'can_open' }],
    ['список другого вида', 'can_open', '<main>Вход</main>', { seen: 'unclear', failureCode: 'can_open' }],
    ['вакансия закрыта, в списке нет', 'vacancy_closed', list(7), { seen: 'unclear', failureCode: 'vacancy_closed' }],
    ['страница не дорисовалась', 'page_not_ready', list(7), { seen: 'unclear', failureCode: 'page_not_ready' }],
    ['кнопки нет', 'no_response_button', list(7), { seen: 'unclear', failureCode: 'no_response_button' }],
  ] as const)('%s', async (_name, code, page, result) => {
    expect(await checkAutoApply(HH, sources(code, page))).toEqual(result);
  });

  it.each(['captcha', 'not_signed_in'])('%s: дальше не читаем, ждём кандидата', async (code) => {
    const seen = sources(code, list());
    expect(await checkAutoApply(HH, seen)).toEqual({ seen: 'unclear', failureCode: code });
    expect(seen.hhResponses).not.toHaveBeenCalled();
  });

  it('кандидат не вошёл, окно занято, команда упала: «не отправлен» не говорим', async () => {
    const out = sources('can_open', list(), { hhWindow: async () => 'signed_out' });
    expect(await checkAutoApply(HH, out)).toEqual({ seen: 'unclear', failureCode: 'not_signed_in' });
    expect(out.hhVacancy).not.toHaveBeenCalled();
    expect(await checkAutoApply(HH, sources('apply_running'))).toEqual({ seen: 'busy' });
    const broken = sources(null, null, { hhVacancy: async () => Promise.reject(new Error('page_load_timeout')) });
    expect(await checkAutoApply(HH, broken)).toEqual({ seen: 'unclear', failureCode: 'look_failed' });
  });
});

describe('B922: hh.ru показывает проверку VPN', () => {
  const vpn = async () => Promise.reject(new Error('hh_vpn_check'));
  it.each<[string, Partial<CheckSources>]>([
    ['окно', { hhWindow: vpn }],
    ['страница вакансии', { hhVacancy: vpn }],
    ['список откликов', { hhResponses: vpn }],
  ])('%s: исход неясен, hh.ru ждёт кандидата', async (_name, over) => {
    vpnLine.noteHhFailure.mockClear();
    expect(await checkAutoApply(HH, sources('can_open', list(), over))).toEqual({ seen: 'unclear', failureCode: 'hh_vpn_check' });
    // Строка про VPN видна и на остальных экранах hh.ru.
    expect(vpnLine.noteHhFailure).toHaveBeenCalled();
  });
});

describe('B922: проверка отклика в LinkedIn', () => {
  it.each([
    ['applied_before', { seen: 'sent' }],
    ['not_applied', { seen: 'not_sent' }],
    ['signed_out', { seen: 'unclear', failureCode: 'not_signed_in' }],
    ['captcha', { seen: 'unclear', failureCode: 'captcha' }],
    ['job_closed', { seen: 'unclear', failureCode: 'job_closed' }],
    ['look_timeout', { seen: 'unclear', failureCode: 'look_timeout' }],
    ['session_window_in_use', { seen: 'busy' }],
    ['linkedin_job_budget_exhausted', { seen: 'busy' }],
    [null, { seen: 'unclear', failureCode: 'look_failed' }],
  ])('%s', async (code, result) => {
    expect(await checkAutoApply(LINKEDIN, sources(code))).toEqual(result);
  });
});

describe('B922: проверка ничего не отправляет', () => {
  it('зовёт только команды чтения', () => {
    const code = readFileSync(join(__dirname, 'autoApplyCheck.ts'), 'utf8');
    const commands = [...code.matchAll(/invokeDesktopCommand<[^>]*>\('([^']+)'/gu)].map(([, name]) => name);
    expect(commands).toEqual(['look_hh_response', 'look_linkedin_application']);
    expect(code).not.toMatch(/run_hh|easy_apply|ats_form|submit/u);
  });

  it('в командах чтения нет скриптов нажатия и заполнения', () => {
    const rust = (file: string) => readFileSync(join(process.cwd(), 'src-tauri/src', file), 'utf8');
    const body = (code: string, name: string) => {
      const start = code.indexOf(`fn ${name}(`);
      expect(start).toBeGreaterThan(0);
      return code.slice(start, code.indexOf('\n}\n', start));
    };
    const hh = rust('hh_apply.rs');
    const linkedin = rust('linkedin_easy_apply.rs');
    const read = [
      body(hh, 'look_hh_response'),
      body(hh, 'wait_to_open'),
      body(linkedin, 'look_for_application'),
      body(linkedin, 'look_until_settled'),
      body(linkedin, 'look_script'),
    ].join('\n');
    expect(read).toMatch(/ready_script\(vacancy_id\)/u);
    expect(read).toMatch(/"watch": true, "look": true/u);
    expect(read).not.toMatch(
      /open_script|submit_script|letter_script|resume_script|popup_script|result_script|step_script|open_response|respond\(|drive\(|fill_and_send|submit: true/u,
    );
  });
});
