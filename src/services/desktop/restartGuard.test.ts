// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cancelRestart, isWorkRunning, prepareRestart, trackCommand, trackRequest, watchEditedText } from './restartGuard';

let stop: () => void;
beforeEach(() => {
  vi.useFakeTimers();
  stop = watchEditedText();
});
afterEach(() => {
  stop();
  cancelRestart();
  document.body.replaceChildren();
  vi.useRealTimers();
});

function typed(value: string, type?: string): HTMLInputElement | HTMLTextAreaElement {
  const field = document.createElement(type ? 'input' : 'textarea');
  if (type) (field as HTMLInputElement).type = type;
  document.body.append(field);
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  return field;
}

async function prepared(): Promise<boolean> {
  const answer = prepareRestart(false);
  await vi.advanceTimersByTimeAsync(5_000);
  return answer;
}
const save = (body: object, ok = true) =>
  trackRequest({ method: 'PUT', body: JSON.stringify(body) }, Promise.resolve({ ok }));

describe('B987: перезапуск и несохранённый текст', () => {
  it('письмо, которое сохраняется по уходу, досохраняется до перезапуска', async () => {
    typed('Здравствуйте!\nПишу о «вакансии».');
    const leave = vi.fn(() => void save({ body: 'Здравствуйте!\nПишу о «вакансии».' }));
    window.addEventListener('pagehide', leave, { once: true });
    await expect(prepared()).resolves.toBe(true);
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('ответ анкеты сохраняется по уходу из поля', async () => {
    const field = typed('Пять лет');
    field.addEventListener('blur', () => void save({ answers: [{ text: 'Пять лет' }] }));
    field.focus();
    await expect(prepared()).resolves.toBe(true);
  });

  it('сервер не принял или сохранил прежний текст: перезапуска нет', async () => {
    typed('Новая правка');
    await save({ body: 'Новая правка' }, false);
    await expect(prepared()).resolves.toBe(false);
    await save({ body: 'Прежний текст' });
    await expect(prepared()).resolves.toBe(false);
  });

  it('закрытая форма, пустое поле и поиск перезапуску не мешают', async () => {
    typed('Форма закрыта').remove();
    typed('  ');
    typed('аналитик', 'search');
    await expect(prepared()).resolves.toBe(true);
  });

  it('ждёт отправку на площадку, но не чтение', () => {
    void trackCommand('read_connector_session_page', new Promise(() => undefined));
    void trackRequest({ method: 'GET' }, new Promise<null>(() => undefined));
    expect(isWorkRunning()).toBe(false);
    void trackCommand('ats_form_submit', new Promise(() => undefined));
    expect(isWorkRunning()).toBe(true);
  });
});
