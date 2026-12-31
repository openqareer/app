// @vitest-environment jsdom
import { act, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LetterScreenState } from '../../vacancies/vacancyLetterController';
import { click, mount, type Mounted } from '../kit/testDom';
import type { ApplyHead } from './model/applyModel';
import type { LetterVariantsState } from './useLetterVariants';

const check = vi.fn<(body: string) => Promise<readonly string[]>>();
vi.mock('../../vacancies/vacancyLetterApi', async (original) => ({
  ...(await original<object>()),
  checkLetterFacts: (body: string) => check(body),
}));
const { LetterStep } = await import('./LetterStep');
const { phraseRange } = await import('./LetterFactsNote');
const { CHECK_DELAY_MS } = await import('./useLetterFacts');

const BUDGET = 'Отвечала за бюджет 420 млн рублей.';
const LAST = 'Последнее место работы — «Ладога Логистик».';
const LETTER = `Здравствуйте! ${BUDGET} ${LAST}`;
const head = {
  title: 'Директор',
  company: 'Ромашка',
  url: 'https://hh.ru/vacancy/1',
  source: 'hh',
} as unknown as ApplyHead;
const variants = {
  total: 1,
  index: 0,
  selected: null,
  selectedId: null,
  locked: true,
} as unknown as LetterVariantsState;
const approve = vi.fn();

function Screen({
  saved = null,
  start = LETTER,
}: {
  readonly saved?: object | null;
  readonly start?: string;
}) {
  const [text, setText] = useState(start);
  const letter = {
    circles: { data: null, loading: false, error: '', retry: vi.fn() },
    circle: { circle: 3, selectedPathId: null, setCircle: vi.fn(), setSelectedPathId: vi.fn() },
    tone: 'executive',
    language: 'auto',
    draft: {
      pitch: null,
      workplaces: [],
      text,
      setText,
      loading: false,
      error: '',
      retry: vi.fn(),
    },
    approval: { saved, busy: false, error: '', approve, reset: vi.fn(), resumeFailure: null },
  } as unknown as LetterScreenState;
  return <LetterStep letter={letter} variants={variants} head={head} onSend={vi.fn()} />;
}

let view: Mounted;
const field = () => view.container.querySelector<HTMLTextAreaElement>('textarea.ap-letter')!;
const note = () => view.container.querySelector('.ap-own')?.textContent ?? null;
const button = (name: string) =>
  [...view.container.querySelectorAll('button')].find((item) => item.textContent?.trim() === name)!;
const pause = () => act(() => vi.advanceTimersByTimeAsync(CHECK_DELAY_MS));
function type(text: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(
      field(),
      text,
    );
    field().dispatchEvent(new Event('input', { bubbles: true }));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  check.mockReset().mockResolvedValue([]);
  approve.mockReset();
});
afterEach(() => {
  view.unmount();
  vi.useRealTimers();
});

describe('B1012: замечание к письму до одобрения', () => {
  it('одна фраза: показана до одобрения, одобрить можно сразу', async () => {
    check.mockResolvedValue([BUDGET]);
    view = mount(<Screen />);
    expect(note()).toBeNull();
    await pause();
    expect(note()).toContain(
      'В письме есть факт, которого нет в профиле:«Отвечала за бюджет 420 млн рублей»',
    );
    expect(button('Одобрить').disabled).toBe(false);
    click(button('Одобрить'));
    expect(approve).toHaveBeenCalledOnce();
  });

  it('две фразы: одна пара кнопок', async () => {
    check.mockResolvedValue([BUDGET, LAST]);
    view = mount(<Screen />);
    await pause();
    expect(note()).toContain('В письме есть факты, которых нет в профиле:');
    expect(note()).toContain('«Последнее место работы — „Ладога Логистик“»');
    expect(view.container.querySelectorAll('.ap-own button')).toHaveLength(2);
  });

  it('«Исправить» выделяет фразу, новый текст сверяется один раз', async () => {
    check.mockResolvedValueOnce([BUDGET]);
    view = mount(<Screen />);
    await pause();
    click(button('Исправить'));
    const { selectionStart, selectionEnd, value } = field();
    expect(value.slice(selectionStart, selectionEnd)).toBe(BUDGET);
    type('Здравствуйте! О');
    type(`Здравствуйте! ${LAST}`);
    expect(note()).toBeNull();
    await pause();
    await pause();
    expect(check.mock.calls).toEqual([[LETTER], [`Здравствуйте! ${LAST}`]]);
    expect(note()).toBeNull();
  });

  it('«Оставить как есть» убирает замечание и не возвращает его после другой правки', async () => {
    check.mockResolvedValue([BUDGET]);
    view = mount(<Screen />);
    await pause();
    click(button('Оставить как есть'));
    expect(note()).toBeNull();
    expect(document.activeElement).toBe(button('Одобрить'));
    type(`${LETTER} Марина`);
    await pause();
    expect(check).toHaveBeenCalledTimes(2);
    expect(note()).toBeNull();
  });

  it('сверка не ответила: экран прежний, второго запроса нет', async () => {
    check.mockRejectedValue(new Error('503'));
    view = mount(<Screen />);
    const before = view.container.innerHTML;
    await pause();
    await pause();
    expect(view.container.innerHTML).toBe(before);
    expect(check).toHaveBeenCalledOnce();
  });

  it('правка во время сверки: ответ на старый текст не показан', async () => {
    let answer: (phrases: readonly string[]) => void = () => undefined;
    check.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    view = mount(<Screen />);
    await pause();
    type(`${LETTER} Марина`);
    await act(async () => answer([BUDGET]));
    expect(note()).toBeNull();
    await pause();
    expect(note()).toBeNull();
  });

  it('одобренное и пустое письмо не сверяются', async () => {
    view = mount(<Screen saved={{ documentId: 'd', approvedAt: '2026-12-31T10:00:00.000Z' }} />);
    await pause();
    view.unmount();
    view = mount(<Screen start="  " />);
    await pause();
    expect(check).not.toHaveBeenCalled();
  });
});

it('фраза находится при другом переносе строки и с обрезанным концом', () => {
  expect(phraseRange('А вот\nбюджет (420) млн.', 'вот бюджет (420)…')).toEqual([2, 18]);
  expect(phraseRange('Другое письмо', 'бюджет')).toBeNull();
});
