import { describe, expect, it } from 'vitest';
import type { ManualApplyItem } from '../../../../../shared/manualApply';
import type { ApplicationView } from '../../../applications/applicationsApi';
import { responseEvents } from '../../today/responseEventsModel';
import { actionPath } from '../ResponsesTable';
import { buildResponseRow } from './responseRow';

const application = {
  id: 'a1',
  stage: 'saved',
  createdAt: '2026-11-25T10:00:00.000Z',
  updatedAt: '2026-11-25T10:00:00.000Z',
  materials: {},
  vacancy: { title: 'Руководитель', company: 'Гринкод', source: 'linkedin' },
} as unknown as ApplicationView;
const item = (over: Partial<ManualApplyItem>): ManualApplyItem => ({
  vacancyId: 'v1',
  applicationId: 'a1',
  title: 'Руководитель',
  company: 'Гринкод',
  url: 'https://www.linkedin.com/jobs/view/1',
  reason: 'linkedin',
  host: 'linkedin.com',
  state: 'ready',
  preparing: false,
  missingAnswers: 0,
  letter: 'Письмо',
  createdAt: '2026-11-25T10:00:00.000Z',
  ...over,
});
const row = (over: Partial<ManualApplyItem>) =>
  buildResponseRow(application, new Date(), { manual: item(over) });

describe('строка «отправить вручную»', () => {
  it('готовый отклик зовёт отправить, с причиной площадки', () => {
    expect(row({})).toMatchObject({ tag: { label: 'готово' }, next: 'Отправить в LinkedIn' });
    expect(actionPath(row({}))).toMatch(/\?step=send$/u);
    expect(row({ reason: 'account_required', host: 'acme.com' }).next).toBe(
      'Нужен аккаунт на acme.com',
    );
    expect(row({ reason: 'sign_in_required', host: 'hh.ru' }).next).toBe('Нужен вход в hh.ru');
  });

  it('вопросы без ответа ведут к анкете, сбор действия не просит', () => {
    const asks = row({ state: 'needs_answer', missingAnswers: 2 });
    expect(asks.next).toBe('2 вопроса без ответа');
    expect(actionPath(asks)).toMatch(/\?step=form$/u);
    expect(row({ state: 'preparing' })).toMatchObject({ action: null, yours: false });
  });

  it('B965: письма нет — отклик не «готово», а черновик, и ведёт к письму', () => {
    const draft = row({ letter: null });
    expect(draft).toMatchObject({ tag: { label: 'черновик' }, next: 'Проверьте и отправьте', yours: true });
    expect(actionPath(draft)).toMatch(/\?step=letter$/u);
    expect(row({ letter: null, state: 'needs_answer', missingAnswers: 1 }).tag.label).toBe('нужен ответ');
  });

  it('на «Сегодня» попадает готовое, а не то, что собирается', () => {
    const events = (over: Partial<ManualApplyItem>) =>
      responseEvents([application], new Date(), new Map([['a1', item(over)]]));
    expect(events({})).toMatchObject([{ failed: false, employer: 'Гринкод' }]);
    expect(events({ state: 'preparing' })).toEqual([]);
    expect(events({ letter: null })).toEqual([]);
    expect(events({ letter: null, state: 'needs_answer', missingAnswers: 1 })).toHaveLength(1);
  });

  describe('B955: резюме устарело', () => {
    const outdated = (manual?: Partial<ManualApplyItem>, vacancyClosed = false) =>
      buildResponseRow(application, new Date(), {
        letterApproved: true,
        resumeOutdated: true,
        vacancyClosed,
        ...(manual ? { manual: item(manual) } : {}),
      });

    it.each([
      ['с вопросами без ответа', { state: 'needs_answer', missingAnswers: 4 } as const],
      ['готовый', {}],
      ['ещё собирается', { state: 'preparing' } as const],
      ['не из очереди', undefined],
    ])('%s: сначала новое резюме, кнопка ведёт к нему', (_name, manual) => {
      const shown = outdated(manual);
      expect(shown).toMatchObject({ next: 'Проверьте новое резюме', yours: true });
      expect(shown.action?.label).toBe('Проверить');
      expect(actionPath(shown)).toMatch(/\?step=resume$/u);
    });

    it('письма нет и резюме устарело: стадия «черновик», первым новое резюме', () => {
      const shown = outdated({ letter: null });
      expect(shown).toMatchObject({ tag: { label: 'черновик' }, next: 'Проверьте новое резюме', yours: true });
      expect(actionPath(shown)).toMatch(/\?step=resume$/u);
      const today = (outdatedIds: ReadonlySet<string>, over: Partial<ManualApplyItem> = {}) =>
        responseEvents([application], new Date(), new Map([['a1', item({ letter: null, ...over })]]), new Set(), outdatedIds);
      expect(today(new Set(['a1']))).toMatchObject([{ title: 'Проверьте новое резюме' }]);
      expect(today(new Set())).toEqual([]);
      expect(today(new Set(['a1']), { state: 'preparing' })).toEqual([]);
    });

    it('вакансию сняли: проверять нечего', () => {
      expect(outdated({}, true)).toMatchObject({
        tag: { label: 'вакансия закрыта' },
        action: null,
      });
    });

    it('«Сегодня» зовёт к новому резюме, а не к вопросам', () => {
      const queue = new Map([['a1', item({ state: 'needs_answer', missingAnswers: 4 })]]);
      const [event] = responseEvents([application], new Date(), queue, new Set(), new Set(['a1']));
      expect(event).toMatchObject({ title: 'Проверьте новое резюме', why: 'Руководитель · Проверьте новое резюме' });
      expect(event?.action.path).toMatch(/\?step=resume$/u);
    });
  });
});
