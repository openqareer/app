// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { HhChatQuestionnaire } from '../../../../shared/hhChatQuestionnaire';
import { click, mount, type Mounted } from '../kit/testDom';

vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ path: '/app/responses/a1/letter', navigate: () => undefined }),
  useScreenChrome: () => undefined,
}));

vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
}));

const api = vi.hoisted(() => ({
  getChatQuestionnaire: vi.fn(),
  saveChatAnswers: vi.fn(),
  markChatSubmitted: vi.fn(),
}));
vi.mock('./data/hhChatQuestionnaireApi', () => api);

const chat = vi.hoisted(() => ({ getApplicationChat: vi.fn(), askChatReply: vi.fn() }));
vi.mock('./data/applicationChatApi', () => chat);
vi.mock('./hh/hhChatPoller', () => ({ requestHhChatStep: vi.fn() }));

const { ChatFormScreen } = await import('./ChatFormScreen');

/** Фикстура o04t: 4 вопроса Т-Технологии, 2 ответа из профиля. */
const FORM: HhChatQuestionnaire = {
  applicationId: 'a1',
  vacancyId: 'cluster-1',
  vacancyTitle: 'Engineering Manager',
  vacancyCompany: 'Т-Технологии',
  state: 'ready',
  formUrl: 'https://chatik.hh.ru/chat/4512345',
  chatUrl: 'https://chatik.hh.ru/chat/4512345',
  receivedAt: '2026-11-12T09:30:00.000Z',
  appliedAt: '2026-11-10T10:00:00.000Z',
  source: 'hh.ru',
  questions: [
    { id: 'q0', text: 'Сколько человек в вашей команде сейчас?', required: true, kind: 'text' },
    { id: 'q1', text: 'Почему рассматриваете смену работы?', required: true, kind: 'text' },
    { id: 'q2', text: 'Когда готовы выйти на работу?', required: true, kind: 'text' },
    { id: 'q3', text: 'Есть ли опыт найма руководителей команд?', required: true, kind: 'text' },
  ],
  answers: [
    { questionId: 'q0', text: '9 человек' },
    { questionId: 'q1', text: 'Хочу вести платформу целиком' },
  ],
  suggestions: [],
  answered: 2,
  total: 4,
  missingRequired: 2,
  readAt: '2026-11-12T09:30:00.000Z',
  submittedAt: null,
};

let view: Mounted | null = null;
const IDLE = { connected: true, chat: null, reply: null, opening: null };
beforeEach(() => {
  chat.getApplicationChat.mockResolvedValue(IDLE);
  chat.askChatReply.mockImplementation(async (_id: string, text: string) => ({
    ...IDLE,
    reply: { text, state: 'pending' },
  }));
  api.getChatQuestionnaire.mockResolvedValue(FORM);
  api.saveChatAnswers.mockImplementation(async () => FORM);
  api.markChatSubmitted.mockResolvedValue(undefined);
});
afterEach(() => {
  vi.useRealTimers();
  view?.unmount();
  vi.clearAllMocks();
});

const flush = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
const buttons = (text: string) =>
  [...view!.container.querySelectorAll('button')].filter((item) => item.textContent === text);

function type(field: HTMLTextAreaElement, value: string): void {
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
    setter.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('B807: o04t — анкета из чата hh.ru', () => {
  it('показывает вопросы, готовые ответы из профиля и шапку отклика по макету', async () => {
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    const text = view.container.textContent ?? '';
    expect(view.container.querySelector('h2')?.textContent).toBe('2 ответа из 4 готовы');
    expect(text).toContain('Engineering Manager · Т-Технологии');
    expect(text).toContain('отклик 10 ноября, hh.ru');
    expect(text).toContain('анкета в чате hh.ru 12 ноября');
    expect(view.container.querySelector('.qa-count')?.textContent).toBe('2 из 4 готовы');
    const fields = [...view.container.querySelectorAll('textarea')];
    expect(fields.map((field) => field.value)).toEqual([
      '9 человек',
      'Хочу вести платформу целиком',
      '',
      '',
    ]);
    expect(buttons('Ответьте на 2 вопроса')).toHaveLength(2);
    expect(buttons('Отправить анкету').every((button) => button.disabled)).toBe(true);
    const tabs = [...view.container.querySelectorAll('.sec-tabs-in a')].map(
      (tab) => tab.textContent,
    );
    expect(tabs).toEqual(['Резюме', 'Письмо', 'Анкета', 'Отправка']);
  });

  it('B947: одна кнопка отправляет ответы в чат hh.ru, повторно не нажимается', async () => {
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    const fields = [...view.container.querySelectorAll('textarea')];
    type(fields[2]!, 'Через месяц');
    type(fields[3]!, 'Да, нанимала двух тимлидов');
    expect(view.container.querySelector('h2')?.textContent).toBe('4 ответа из 4 готовы');
    expect(chat.askChatReply).not.toHaveBeenCalled();
    click(buttons('Отправить анкету')[0]!);
    await flush();
    await flush();
    expect(chat.askChatReply).toHaveBeenCalledTimes(1);
    expect(chat.askChatReply).toHaveBeenCalledWith(
      'a1',
      expect.stringContaining('Когда готовы выйти на работу?\nЧерез месяц'),
    );
    expect(buttons('Отправить анкету').every((button) => button.disabled)).toBe(true);
    expect(view.container.textContent).toContain('отправляется');
    expect(api.markChatSubmitted).not.toHaveBeenCalled();
  });

  it('B947: после доставки кнопка не оживает, пока анкета не перечитана', async () => {
    vi.useFakeTimers();
    const tick = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
    view = mount(<ChatFormScreen applicationId="a1" />);
    await tick(0);
    const fields = [...view.container.querySelectorAll('textarea')];
    type(fields[2]!, 'Через месяц');
    type(fields[3]!, 'Да');
    click(buttons('Отправить анкету')[0]!);
    await tick(0);
    await tick(5000);
    expect(buttons('Отправить анкету').every((button) => button.disabled)).toBe(true);
  });

  it('B947: неудачная отправка видна и даёт повторить', async () => {
    const text = FORM.answers
      .map((answer, index) => `${FORM.questions[index]!.text}\n${answer.text}`)
      .join('\n\n');
    chat.getApplicationChat.mockResolvedValue({ ...IDLE, reply: { text, state: 'failed' } });
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    expect(view.container.textContent).toContain('Ответ не отправлен. Текст сохранён.');
  });

  it('без анкеты в чате не оставляет тупика', async () => {
    api.getChatQuestionnaire.mockResolvedValue({ ...FORM, state: 'none', questions: [], total: 0 });
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    expect(view.container.textContent).toContain('В чате hh.ru нет анкеты');
    expect(view.container.textContent).toContain('Открыть: отклик');
  });
});

describe('B947: что отправлено по поручению', () => {
  const autoReplies = [
    {
      question: 'Владеете ли вы английским на уровне не ниже B2?',
      answer: 'Да',
      sentAt: '2026-11-12T09:41:00.000Z',
    },
  ];

  it('без анкеты к заполнению — «Ответ отправлен»: вопрос, ответ и время', async () => {
    api.getChatQuestionnaire.mockResolvedValue({ ...FORM, state: 'none', questions: [] });
    chat.getApplicationChat.mockResolvedValue({ ...IDLE, autoReplies });
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    const text = view.container.textContent ?? '';
    expect(view.container.querySelector('h2')?.textContent).toBe('Ответ отправлен');
    expect(text).toContain('Engineering Manager · Т-Технологии');
    expect(text).toContain('Владеете ли вы английским на уровне не ниже B2?');
    expect(view.container.querySelector('.qa-a')?.textContent).toBe('Да');
    expect(view.container.querySelector('.qa-meta')?.textContent).toMatch(/Отправлено 12 ноября/u);
  });

  it('смешанное: вопросы, которые ждут человека, и отправленное раньше под ними', async () => {
    chat.getApplicationChat.mockResolvedValue({ ...IDLE, autoReplies });
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    expect(view.container.querySelector('h2')?.textContent).toBe('2 ответа из 4 готовы');
    expect([...view.container.querySelectorAll('h2')].map((h) => h.textContent)).toContain(
      'Ответ отправлен',
    );
    expect(view.container.querySelector('.qa-a')?.textContent).toBe('Да');
  });

  it('макет «b»: один вопрос — «Ответьте работодателю» и одна кнопка «Отправить»', async () => {
    api.getChatQuestionnaire.mockResolvedValue({
      ...FORM,
      questions: [FORM.questions[2]!],
      answers: [],
      total: 1,
      answered: 0,
    });
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    expect(view.container.querySelector('h2')?.textContent).toBe('Ответьте работодателю');
    expect(view.container.querySelector('.qa-count')?.textContent).toBe('Ответ не отправлен');
    expect(view.container.textContent).not.toContain('анкету');
    expect(buttons('Отправить').length).toBeGreaterThan(0);
    expect(buttons('Отправить').every((button) => button.disabled)).toBe(true);
    expect(buttons('Ответьте на 1 вопрос')).toHaveLength(0);
  });

  const single = {
    ...FORM,
    questions: [FORM.questions[2]!],
    answers: [{ questionId: 'q2', text: 'Через месяц' }],
    total: 1,
    answered: 1,
  };

  it('макет «b» на компьютере: «Отправить» стоит в карточке под «Ответ не отправлен»', async () => {
    api.getChatQuestionnaire.mockResolvedValue(single);
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    const card = view.container.querySelector('.qa-side')!;
    expect(card.querySelector('button')?.textContent).toBe('Отправить');
    expect(view.container.querySelector('.act-dock')).toBeNull();
  });

  it('один вопрос, ответ ушёл: «Ответ не отправлен» не остаётся рядом', async () => {
    api.getChatQuestionnaire.mockResolvedValue({
      ...single,
      submittedAt: '2026-11-12T10:00:00.000Z',
    });
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    expect(view.container.textContent).toContain('Ответ отправлен');
    expect(view.container.textContent).not.toContain('Ответ не отправлен');
    expect(view.container.querySelector('.qa-side')).toBeNull();
  });

  it.each([
    [1, 2, '1 из 2 готов'],
    [2, 5, '2 из 5 готовы'],
    [5, 7, '5 из 7 готово'],
  ])('счётчик готовых: %i из %i', async (answered, total, line) => {
    const questions = Array.from({ length: total }, (_, index) => ({
      id: `n${index}`,
      text: `Вопрос ${index + 1}?`,
      required: true,
      kind: 'text' as const,
    }));
    api.getChatQuestionnaire.mockResolvedValue({
      ...FORM,
      questions,
      answers: questions.slice(0, answered).map(({ id }) => ({ questionId: id, text: 'Да' })),
    });
    view = mount(<ChatFormScreen applicationId="a1" />);
    await flush();
    expect(view.container.querySelector('.qa-count')?.textContent).toBe(line);
  });
});
