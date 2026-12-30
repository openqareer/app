// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { ApplicationView } from '../../applications/applicationsApi';
import { createElement } from 'react';
import { throwApiError } from '../../coach/apiClient';
import { mount } from '../kit/testDom';
import { existingResponseId, openExistingFirst, sentNote, useSentElsewhere } from './existingResponse';

const application = (stage: string) =>
  ({ id: 'r1', clusterId: 'v1', stage }) as unknown as ApplicationView;

describe('повторный отклик на ту же вакансию (B801)', () => {
  it('отправленный отклик открывается вместо нового письма', () => {
    expect(existingResponseId('v1', [application('applied')])).toBe('r1');
    expect(existingResponseId('v1', [application('interview')])).toBe('r1');
  });
  it('черновик, архив, другая вакансия и письмо самого отклика — как раньше', () => {
    expect(existingResponseId('v1', [application('saved')])).toBeNull();
    const skipped = { ...application('archived'), reachedStages: ['saved', 'archived'] } as ApplicationView;
    expect(existingResponseId('v1', [skipped])).toBeNull();
    expect(existingResponseId('v2', [application('applied')])).toBeNull();
    expect(existingResponseId('r1', [application('saved')])).toBeNull();
  });
  // P1 30.12: письмо отправленного отклика снова предлагало «Откликнуться».
  it('прямой адрес, «Отклики», «Сегодня», уведомление: письмо отправленного отклика не открывается', () => {
    for (const stage of ['applied', 'responded', 'interview', 'offer', 'rejected'])
      expect(existingResponseId('r1', [application(stage)])).toBe('r1');
  });
  it('отправленный и убранный в архив тоже не откликается заново', () => {
    const archived = { ...application('archived'), appliedAt: '2026-12-16T10:32:24.000Z' };
    expect(existingResponseId('v1', [archived])).toBe('r1');
    expect(existingResponseId('r1', [archived])).toBe('r1');
  });
  it('адрес черновика-дубля открывает отправленный отклик той же вакансии', () => {
    const draft = { ...application('saved'), id: 'r0' };
    expect(existingResponseId('r0', [draft, application('applied')])).toBe('r1');
  });
  it('черновик-дубль раньше отправленного: открывается отправленный', () => {
    const draft = { ...application('saved'), id: 'r0' };
    expect(existingResponseId('v1', [draft, application('applied')])).toBe('r1');
  });
  // Решение владельца 26.11: «Поправить резюме» из разбора отказа открывает шаг «Резюме».
  it('правка резюме после отказа открывается, отклик с неё не уходит', () => {
    expect(existingResponseId('r1', [application('rejected')], '?step=resume')).toBeNull();
    expect(existingResponseId('r1', [application('rejected')], '?step=letter')).toBe('r1');
    expect(existingResponseId('r1', [application('applied')], '?step=resume')).toBe('r1');
    expect(sentNote(application('rejected'))).toBe('Отклик уже отправлен.');
    expect(sentNote(application('saved'))).toBeUndefined();
    expect(sentNote(null)).toBeUndefined();
  });
  it('журнал пути в записи истории остаётся', () => {
    const state = { journey: ['a', 'b'] };
    window.history.replaceState(state, '', '/app/responses/v1');
    const moved = vi.fn();
    window.addEventListener('popstate', moved, { once: true });
    void openExistingFirst('v1', [application('applied')], new AbortController().signal);
    expect(moved).toHaveBeenCalledOnce();
    expect(window.history.state).toEqual(state);
    expect(window.location.pathname).toContain('r1');
  });
  it('ссылка на письмо самого отправленного отклика ведёт на отклик', () => {
    window.history.replaceState({}, '', '/app/responses/r1/letter');
    void openExistingFirst('r1', [application('applied')], new AbortController().signal);
    expect(window.location.pathname).toBe('/app/responses/r1');
  });
  it('сервер узнал дубль по объявлению: 409 открывает отправленный отклик', async () => {
    window.history.replaceState({ journey: ['a'] }, '', '/app/responses/v2');
    mount(
      createElement(function Screen() {
        useSentElsewhere('v2');
        return null;
      }),
    );
    const error = { code: 'already_applied', message: 'Отклик уже отправлен.', details: { applicationId: 'r9' } };
    await throwApiError(new Response(JSON.stringify({ error }), { status: 409 })).catch(() => undefined);
    expect(window.location.pathname).toContain('r9');
    expect(window.history.state).toEqual({ journey: ['a'] });
  });
});
