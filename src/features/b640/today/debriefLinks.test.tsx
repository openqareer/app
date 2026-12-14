// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ApplicationView } from '../../../../server/domain/applicationDerivedFields';
import { loadDebrief } from '../interview/data/debriefApi';
import { act } from 'react';
import { mount, type Mounted } from '../kit/testDom';
import type { B640Notification } from './b640NotificationsApi';
import { feedAction, pinnedAction } from './feedModel';
import { InterviewToast } from './InterviewToast';

const api = vi.hoisted(() => ({ requested: [] as string[] }));
const notice = vi.hoisted(() => ({ items: [] as unknown[] }));

vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ navigate: vi.fn(), path: '/app/today' }),
}));
vi.mock('./b640NotificationsApi', () => ({
  listB640Notifications: async () => ({
    items: [],
    pinned: notice.items,
    unreadCount: 1,
    nextCursor: null,
  }),
}));
vi.mock('../../applications/applicationsApi', () => ({
  listApplicationsPool: async () => ({
    items: [{ id: 'app-qtech' }, { id: 'app-intouch' }] as unknown as ApplicationView[],
  }),
}));
vi.mock('../../coach/apiClient', () => ({
  apiFetch: async (path: string) => {
    api.requested.push(path);
    return new Response(null, { status: 404 });
  },
  readData: async () => null,
  readDataObject: async () => null,
}));

const debrief = (patch: Partial<B640Notification> = {}): B640Notification => ({
  id: 'n1',
  kind: 'interview_debrief',
  category: 'invitations',
  important: true,
  title: 'Как прошло интервью с Intouch Group?',
  company: 'Intouch Group',
  role: 'CTO',
  eventAt: null,
  createdAt: '2026-12-10T09:00:00.000Z',
  readAt: null,
  sourceType: 'interview',
  sourceId: 'iv-intouch',
  applicationId: 'app-intouch',
  ...patch,
});

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  view = null;
  api.requested.length = 0;
});

describe('уведомление об интервью ведёт на своё интервью', () => {
  it('лента и строка «Важно» несут id отклика этого интервью', () => {
    expect(feedAction(debrief()).path).toBe('/app/responses/app-intouch/debrief');
    expect(pinnedAction(debrief()).path).toBe('/app/responses/app-intouch/debrief');
  });

  it('отклика у события нет — открываются «Отклики», а не чужой разбор', () => {
    expect(feedAction(debrief({ applicationId: null })).path).toBe('/app/responses');
  });

  it('тост на «Сегодня» несёт тот же адрес', async () => {
    notice.items = [debrief()];
    view = mount(<InterviewToast />);
    await act(async () => {});
    expect(view.container.querySelector('a.btn')?.getAttribute('href')).toBe(
      '/app/responses/app-intouch/debrief',
    );
  });

  it('«Подготовиться» из ленты и строки «Важно» — подготовка своего интервью', () => {
    const reminder = debrief({ kind: 'interview_reminder' });
    expect(feedAction(reminder).path).toBe('/app/responses/app-intouch/interview');
    expect(pinnedAction(reminder).path).toBe('/app/responses/app-intouch/interview');
    expect(feedAction({ ...reminder, applicationId: null }).path).toBe('/app/responses');
  });

  it('«Подготовиться» в тосте на «Сегодня» несёт тот же адрес', async () => {
    notice.items = [debrief({ kind: 'interview_reminder' })];
    view = mount(<InterviewToast />);
    await act(async () => {});
    expect(view.container.querySelector('a.btn')?.getAttribute('href')).toBe(
      '/app/responses/app-intouch/interview',
    );
  });

  it('экран по id из адреса читает разбор именно этого отклика', async () => {
    const data = await loadDebrief('app-intouch', new AbortController().signal);
    expect(data?.response.id).toBe('app-intouch');
    expect(api.requested).toEqual(['/api/v1/candidate/applications/app-intouch/debrief']);
  });
});
