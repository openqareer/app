// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { SkillQuestion, type SkillQuestionProps } from './SkillQuestion';

const IDLE = vi.hoisted(() => ({
  supported: true,
  recording: false,
  settling: false,
  starting: false,
  denied: false,
}));
const voice = vi.hoisted(() => ({
  state: { supported: true, recording: false, settling: false, starting: false, denied: false },
  failure: null as string | null,
  start: vi.fn(),
  stop: vi.fn(),
}));
vi.mock('../voice/useVoiceInput', () => ({
  useVoiceInput: () => ({
    ...voice.state,
    failure: voice.failure,
    notice: null,
    start: voice.start,
    stop: voice.stop,
  }),
}));

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  view = null;
  voice.state = { ...IDLE };
  voice.failure = null;
  voice.start.mockClear();
  voice.stop.mockClear();
  vi.useRealTimers();
});

const props = (patch: Partial<SkillQuestionProps>): SkillQuestionProps => ({
  position: { label: 'Управление сроками', number: 2, total: 5 },
  title: 'Сроки сорвались. Что сделаете?',
  criteria: ['Исходные данные и риск', 'Порядок действий', 'Проверка результата'],
  answer: 'Разберу причины с командой.',
  busy: false,
  failed: false,
  onChange: () => undefined,
  onSubmit: () => undefined,
  onRetry: () => undefined,
  onLater: () => undefined,
  ...patch,
});

function show(patch: Partial<SkillQuestionProps> = {}) {
  view = mount(
    <>
      <header className="topbar" />
      <SkillQuestion {...props(patch)} />
    </>,
  );
  return view.container;
}

const button = (name: string) =>
  [...document.querySelectorAll('button')].find(
    (item) => item.textContent === name || item.getAttribute('aria-label') === name,
  ) ?? null;

describe('SkillQuestion: вопрос на 390 по макету career-skills', () => {
  it('прогресс, заголовок, пункты строчными, поле без видимой подписи, «Проверить ответ»', () => {
    const container = show();
    const bar = container.querySelector('progress');
    expect([bar?.value, bar?.max]).toEqual([2, 5]);
    expect(container.textContent).toContain('Вопрос 2 из 5');
    expect(container.querySelector('h2')?.textContent).toBe('Сроки сорвались. Что сделаете?');
    expect([...container.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
      'исходные данные и риск',
      'порядок действий',
      'проверка результата',
    ]);
    expect(container.querySelector('label')?.className).toBe('vh');
    expect(container.querySelector('textarea')?.placeholder).toBe('Ваш ответ');
    expect(button('Проверить ответ')).not.toBeNull();
    expect(button('Надиктовать')).not.toBeNull();
    expect(container.textContent).not.toContain('Пропустить');
  });

  it('«Продолжить позже» лежит в «Ещё» шапки', () => {
    const onLater = vi.fn();
    show({ onLater });
    click(document.querySelector('.topbar button[aria-label="Ещё"]'));
    click(button('Продолжить позже'));
    expect(onLater).toHaveBeenCalledOnce();
  });

  it('идёт запись: время и «Остановить запись»', () => {
    vi.useFakeTimers();
    voice.state = { ...voice.state, recording: true };
    const container = show();
    act(() => {
      vi.advanceTimersByTime(42_000);
    });
    expect(container.textContent).toContain('Запись · 0:42');
    click(button('Остановить запись'));
    expect(voice.stop).toHaveBeenCalledOnce();
  });

  it('нет доступа к микрофону — строка на месте', () => {
    voice.failure = 'mic';
    expect(show().textContent).toContain(
      'Нет доступа к микрофону. Разрешите его или напишите ответ.',
    );
  });

  it('пока кейс оценивается, на месте «Оцениваем ответ»', () => {
    expect(show({ busy: true }).querySelector('[aria-busy="true"]')?.textContent).toContain(
      'Оцениваем ответ',
    );
  });

  it('вопрос о роли без пунктов не оценивается — строки нет', () => {
    expect(show({ busy: true, criteria: undefined }).textContent).not.toContain('Оцениваем ответ');
  });

  it('сбой оценки: «Оценка не получилась.» и «Повторить»', () => {
    const onRetry = vi.fn();
    const container = show({ failed: true, onRetry });
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'Оценка не получилась.',
    );
    click(button('Повторить'));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('SkillQuestion: расшифровка и запуск записи', () => {
  it('идёт расшифровка: без таймера «Запись» и без «Остановить запись»', () => {
    voice.state = { ...voice.state, settling: true };
    const container = show();
    expect(container.textContent).toContain('Расшифровываем…');
    expect(container.textContent).not.toContain('Запись ·');
    expect(button('Остановить запись')).toBeNull();
    expect(button('Надиктовать')).toBeNull();
  });

  it('пока запись запускается, второе нажатие микрофона её не открывает', () => {
    voice.state = { ...voice.state, starting: true };
    show();
    const mic = button('Надиктовать');
    expect(mic?.disabled).toBe(true);
    click(mic);
    expect(voice.start).not.toHaveBeenCalled();
  });
});
