// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AutoApplyState } from '../../../../shared/autoApply';
import { click, mount, type Mounted } from '../kit/testDom';

const api = vi.hoisted(() => ({ pauseCandidateAutomation: vi.fn(), resumeCandidateAutomation: vi.fn() }));
const consentApi = vi.hoisted(() => ({ grantAccountCapabilityConsent: vi.fn() }));
const desktop = vi.hoisted(() => ({ openHhSignIn: vi.fn(), showHhCaptcha: vi.fn() }));
const checks = vi.hoisted(() => ({ markAutoCheckSeen: vi.fn() }));
vi.mock('../apply/data/autoApplyApi', () => checks);
const environment = vi.hoisted(() => ({ tauri: true }));
const linkedin = vi.hoisted(() => ({ openEasyApplyWindow: vi.fn() }));
vi.mock('../../automation/automationApi', () => api);
vi.mock('../apply/linkedin/easyApplyFailure', () => linkedin);
vi.mock('../../account/accountCapabilityConsentApi', () => consentApi);
vi.mock('../apply/hh/hhDesktop', () => desktop);
vi.mock('../../../services/desktop/desktopBridge', async (original) => ({
  ...(await original<object>()),
  isTauriEnvironment: () => environment.tauri,
}));
vi.mock('../shell/Link', () => ({
  Link: ({ to, children, className }: { to: string; children: unknown; className?: string }) => (
    <a href={to} className={className}>{children as never}</a>
  ),
}));

const { AutoApplyNotice } = await import('./AutoApplyNotice');

const CALM: AutoApplyState = { stop: null, unconfirmed: null, waiting: null, unanswered: 0, waitingForApp: 0 };
let view: Mounted | null = null;
const reload = vi.fn();
const onSetup = vi.fn();
const onAnswer = vi.fn();
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
const show = (state: Partial<AutoApplyState>) => {
  view?.unmount();
  view = mount(<AutoApplyNotice state={{ ...CALM, ...state }} on onSetup={onSetup} onAnswer={onAnswer} reload={reload} />);
};
const text = () => view?.container.textContent ?? '';
const labels = () => [...(view?.container.querySelectorAll('.re-line button, .re-line a') ?? [])].map((b) => b.textContent);
const button = (label: string) =>
  [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === label) ?? null;
const stopped = (code: string, applicationId: string | null = null) => ({
  stop: { code, company: applicationId ? 'Ромашка' : null, applicationId },
});

beforeEach(() => {
  vi.resetAllMocks();
  environment.tauri = true;
  localStorage.clear();
});
afterEach(() => { view?.unmount(); view = null; });

describe('B922: состояние автооткликов', () => {
  it('всё идёт — строки нет', () => {
    show({});
    expect(text()).toBe('');
  });

  it('капча: окно hh.ru открывается, отправку возобновляет сам кандидат', async () => {
    show(stopped('captcha', 'card-1'));
    expect(labels()).toEqual(['Открыть окно hh.ru', 'Продолжить']);
    click(button('Открыть окно hh.ru'));
    expect(desktop.showHhCaptcha).toHaveBeenCalledOnce();
    expect(api.resumeCandidateAutomation).not.toHaveBeenCalled();
    api.resumeCandidateAutomation.mockResolvedValue(undefined);
    click(button('Продолжить'));
    await flush();
    expect(api.resumeCandidateAutomation).toHaveBeenCalledOnce();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('«Продолжить» снимает остановку той площадки, которую видно', async () => {
    api.resumeCandidateAutomation.mockResolvedValue(undefined);
    show({ stop: { code: 'no_confirmation', platform: 'linkedin', company: 'Ромашка', applicationId: 'card-1' } });
    click(button('Продолжить'));
    await flush();
    expect(api.resumeCandidateAutomation).toHaveBeenCalledWith('linkedin');
  });

  it('отклик не подтвердился: строка ведёт в него и скрывается, серия не стоит', async () => {
    checks.markAutoCheckSeen.mockResolvedValue(undefined);
    show({ unconfirmed: { taskId: 't1', code: 'no_confirmation', platform: 'site', company: 'Ромашка', applicationId: 'card-1' } });
    expect(text()).toContain('Ромашка: сайт работодателя не подтвердил отклик, проверьте его');
    expect(labels()).toEqual(['Открыть отклик', 'Скрыть']);
    click(button('Скрыть'));
    await flush();
    expect(checks.markAutoCheckSeen).toHaveBeenCalledWith('t1');
    expect(api.resumeCandidateAutomation).not.toHaveBeenCalled();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('VPN у hh.ru: одна кнопка «Повторить», отклик берётся снова только по ней', async () => {
    api.resumeCandidateAutomation.mockResolvedValue(undefined);
    show(stopped('hh_vpn_check'));
    expect(labels()).toEqual(['Повторить']);
    expect(api.resumeCandidateAutomation).not.toHaveBeenCalled();
    click(button('Повторить'));
    await act(async () => undefined);
    expect(api.resumeCandidateAutomation).toHaveBeenCalledOnce();
  });

  it('B982: резюме подтверждают в приложении; браузер называет его и ведёт на его страницу', () => {
    const link = () => view?.container.querySelector('.re-line a')?.getAttribute('href');
    show(stopped('hh_resumes_not_read'));
    expect(text()).toContain('Подтвердите резюме на hh.ru для автооткликов');
    expect(labels()).toEqual(['Выбрать резюме']);
    expect(link()).toBe('/app/account/connections?hh=resumes');
    environment.tauri = false;
    show(stopped('hh_resumes_not_read'));
    expect(text()).toContain('Подтвердите резюме на hh.ru в приложении OpenQareer');
    expect(labels()).toEqual(['Приложение OpenQareer']);
    expect(link()).toBe('/app/account/app');
  });

  it.each([true, false])('старое приложение: строка ведёт на страницу обновления (в приложении: %s)', (tauri) => {
    environment.tauri = tauri;
    show(stopped('app_update_required'));
    expect(text()).toContain('Обновите приложение OpenQareer, чтобы автоотклики продолжились');
    expect(labels()).toEqual(['Приложение OpenQareer']);
    expect(view?.container.querySelector('.re-line a')?.getAttribute('href')).toBe('/app/account/app');
  });

  it('приложение закрыто: строка видна в браузере, а в самом приложении её нет', () => {
    show({ waitingForApp: 2 });
    expect(text()).toBe('');
    environment.tauri = false;
    show({ waitingForApp: 2 });
    expect(text()).toContain('2 отклика ждут отправки: откройте приложение на компьютере');
  });

  it('в браузере окна hh.ru нет, кнопка к нему не показывается', () => {
    environment.tauri = false;
    show(stopped('captcha'));
    expect(labels()).toEqual(['Продолжить']);
  });

  it('LinkedIn просит войти: открывается его окно, продолжает сам кандидат', () => {
    show(stopped('linkedin_not_signed_in'));
    expect(labels()).toEqual(['Открыть LinkedIn', 'Продолжить']);
    click(button('Открыть LinkedIn'));
    expect(linkedin.openEasyApplyWindow).toHaveBeenCalledWith('login', null);
    environment.tauri = false;
    show(stopped('linkedin_captcha'));
    expect(labels()).toEqual(['Продолжить']);
  });

  it('неизвестный исход ведёт в этот отклик', () => {
    show(stopped('no_confirmation', 'card-1'));
    expect(labels()).toEqual(['Открыть отклик', 'Продолжить']);
    expect(view?.container.querySelector('a')?.getAttribute('href')).toContain('card-1');
  });

  it('возобновить не вышло — строка говорит об этом, список не перечитывается', async () => {
    show(stopped('no_confirmation', 'card-1'));
    api.resumeCandidateAutomation.mockRejectedValue(new Error('сеть'));
    click(button('Продолжить'));
    await flush();
    expect(text()).toContain('Не получилось возобновить автоотклики');
    expect(reload).not.toHaveBeenCalled();
  });

  it('согласие на отправку записывается только после его текста', async () => {
    show(stopped('apply_mandate_required'));
    expect(labels()).toEqual(['Дать согласие']);
    click(button('Дать согласие'));
    expect(consentApi.grantAccountCapabilityConsent).not.toHaveBeenCalled();
    consentApi.grantAccountCapabilityConsent.mockResolvedValue(undefined);
    const inDialog = [...document.querySelectorAll('.actions button')].find((b) => b.textContent?.trim() === 'Дать согласие');
    click(inDialog ?? null);
    await flush();
    expect(consentApi.grantAccountCapabilityConsent).toHaveBeenCalledWith('actions_on_behalf', expect.any(String));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('письмо на одобрение открывается на шаге письма', () => {
    show({ waiting: { count: 1, company: 'Василёк', applicationId: 'card-2' } });
    expect(text()).toContain('Василёк: письмо ждёт вашего одобрения');
    expect(view?.container.querySelector('a')?.getAttribute('href')).toMatch(/card-2.*\?step=letter$/u);
  });

  it('30 без ответа: «Поставить на паузу» ставит неделю, «Оставить» убирает строку и помнится', async () => {
    show({ unanswered: 30 });
    expect(labels()).toEqual(['Поставить на паузу', 'Оставить']);
    api.pauseCandidateAutomation.mockResolvedValue(undefined);
    click(button('Поставить на паузу'));
    await flush();
    expect(api.pauseCandidateAutomation).toHaveBeenCalledWith(7);
    click(button('Оставить'));
    expect(text()).toBe('');
    show({ unanswered: 31 });
    expect(text()).toBe('');
    show({ unanswered: 60 });
    expect(text()).toContain('На 60 последних автооткликов пока нет ответа');
  });
});
