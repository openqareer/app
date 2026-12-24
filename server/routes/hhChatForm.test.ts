import { describe, expect, it, vi } from 'vitest';
import type { ApplicationChat, ChatMessage } from '../../shared/applicationChat';
import type { StoredQuestionnaire } from '../candidate/sqliteQuestionnaireRepository';
import { hhQuestions } from '../domain/applicationQuestionnaire';
import { syncChatForm } from './hhChatForm';

/** B947: анкета выводится из сохранённой переписки — и у чата, открытого старым приложением. */
const asked: ChatMessage = {
  from: 'employer',
  text: 'Есть ли у вас бэкграунд в облаках?',
  sentAt: '2026-12-24T08:16:04.063Z',
};
const reply = (text: string, sentAt = '2026-12-24T09:00:00.000Z'): ChatMessage => ({
  from: 'candidate',
  text,
  sentAt,
});

function harness(messages: ChatMessage[], stored: Partial<StoredQuestionnaire> | null = null) {
  const chat: ApplicationChat = { closed: false, unread: false, messages };
  const forms = {
    get: vi.fn(() => stored as StoredQuestionnaire | null),
    saveQuestions: vi.fn(),
    saveAnswers: vi.fn(),
    markSubmitted: vi.fn(),
  };
  const chats = { get: () => chat, chatId: () => '5888900171' };
  syncChatForm(chats, forms, 'c1', 'a1');
  return forms;
}

const known = {
  questions: [{ id: 'q', text: asked.text, required: true, kind: 'text' as const }],
  answers: [],
  readAt: asked.sentAt,
  submittedAt: null,
};

describe('B947 syncChatForm', () => {
  it('создаёт анкету по вопросу работодателя', () => {
    const forms = harness([asked]);
    expect(forms.saveQuestions).toHaveBeenCalledWith(
      'c1',
      'hh-chat:a1',
      expect.objectContaining({
        formUrl: 'https://hh.ru/chat/5888900171',
        readAt: asked.sentAt,
        questions: [expect.objectContaining({ text: asked.text, kind: 'text' })],
      }),
    );
  });

  it('ничего не переписывает, пока вопрос тот же', () => {
    expect(harness([asked], known).saveQuestions).not.toHaveBeenCalled();
  });

  it('ответ кандидата в чате отмечает анкету отправленной', () => {
    expect(harness([asked, reply('Да.')], known).markSubmitted).toHaveBeenCalledWith(
      'c1',
      'hh-chat:a1',
      expect.any(String),
    );
  });

  it('повтор того же вопроса после свободного ответа сохраняет прежний ответ', () => {
    const [question] = hhQuestions([{ text: asked.text, required: true, kind: 'text' }]);
    const answers = [{ questionId: question!.id, text: 'Да, 10 лет.' }];
    const again = { ...asked, sentAt: '2026-12-24T09:00:02.000Z' };
    const forms = harness([asked, reply('Да, 10 лет.'), again], {
      ...known,
      questions: [question!],
      answers,
      submittedAt: '2026-12-24T09:00:01.000Z',
    });
    expect(forms.saveAnswers).toHaveBeenCalledWith('c1', 'hh-chat:a1', answers);
  });

  it('следующий вопрос робота открывает анкету заново', () => {
    const next = { ...asked, text: 'Сколько лет?', sentAt: '2026-12-24T09:00:01.000Z' };
    const forms = harness([asked, reply('Да.'), next], {
      ...known,
      submittedAt: '2026-12-24T09:00:03.000Z',
    });
    expect(forms.saveQuestions).toHaveBeenCalledWith(
      'c1',
      'hh-chat:a1',
      expect.objectContaining({ reopen: true, readAt: next.sentAt }),
    );
  });
});
