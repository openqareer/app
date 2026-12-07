// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { Agreements, NextPrep } from './DebriefAside';
import { ShareLine } from './DebriefQuestions';
import { VoicesBlock } from './UploadVoices';
import type { DebriefData } from './data/debriefApi';

const narrow = vi.hoisted(() => ({ value: true }));
vi.mock('../career/useNarrowScreen', () => ({ useNarrowScreen: () => narrow.value }));
vi.mock('../shell/ShellContext', () => ({ useShell: () => ({ navigate: () => undefined }) }));

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  narrow.value = true;
});

const data = {
  response: { id: 'r1' },
  debrief: {
    interviewerName: null,
    voices: {
      status: 'ready',
      candidate: null,
      items: [
        { sharePercent: 58, quote: 'Запуск занял четыре месяца' },
        { sharePercent: 42, quote: 'Вилку мы видим такую' },
      ],
    },
  },
} as unknown as DebriefData;

describe('«Интервью» на 390', () => {
  it('голоса: без своей карточки, имя и «К разбору» видны до ответа, кнопки не чипы', () => {
    view = mount(<VoicesBlock data={data} />);
    const { container } = view;
    expect(container.querySelector('section')).toBeNull();
    expect(container.textContent).toContain('Голос 1: это вы?');
    expect(container.textContent).toContain('Голос 2: интервьюер');
    expect(container.querySelector('input')).not.toBeNull();
    expect(container.querySelector('a')?.textContent).toBe('К разбору');
    expect(container.querySelector('.chip')).toBeNull();
  });

  it('голоса на широком экране прежние: своя карточка и чипы', () => {
    narrow.value = false;
    view = mount(<VoicesBlock data={data} />);
    expect(view.container.querySelector('section h3')?.textContent).toBe('Чей голос');
    expect(view.container.querySelectorAll('.chip')).toHaveLength(2);
    expect(view.container.querySelector('input')).toBeNull();
  });

  it('темп подписан «слов в минуту»', () => {
    view = mount(
      <ShareLine
        metrics={
          { candidateSharePercent: 58, wordsPerMinute: 135, longPauses: 3, durationMs: 1 } as never
        }
      />,
    );
    expect(view.container.textContent).toContain('слов в минуту');
  });

  it('«К следующей встрече» — заголовок и ссылка, без «Из записи»', () => {
    view = mount(
      <>
        <Agreements responseId="r1" items={[{ atMs: 0, text: 'Созвон' } as never]} />
        <NextPrep responseId="r1" items={['Цифры по команде']} />
      </>,
    );
    expect(view.container.textContent).not.toContain('Из записи');
    expect(view.container.querySelector('#db-next')?.textContent).toBe('К следующей встрече');
    expect(view.container.querySelector('a.btn')?.className).toBe('btn is-quiet');
  });
});
