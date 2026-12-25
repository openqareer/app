// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../../kit/testDom';

const api = vi.hoisted(() => ({ takeLinkedinByHand: vi.fn(), settleByHand: vi.fn() }));
const desktop = vi.hoisted(() => ({ runEasyApplyInSession: vi.fn() }));
vi.mock('../data/autoApplyApi', () => api);
vi.mock('./easyApplyDesktop', () => desktop);
const facts = vi.hoisted(() => ({ loadAtsFacts: vi.fn(), loadAtsResume: vi.fn() }));
vi.mock('../ats/atsFacts', () => facts);
vi.mock('./sentWatch', () => ({ stopSentWatch: vi.fn(), useSentWatch: vi.fn() }));
vi.mock('../../../../services/desktop/desktopBridge', async (original) => ({
  ...(await original<object>()),
  isTauriEnvironment: () => true,
}));

const { useEasyApplyFill } = await import('./EasyApplyFill');

const GENERAL = { kind: 'master', versionId: null, documentId: 'd', snapshotAt: '' } as const;

interface ScreenProps {
  readonly approved?: typeof GENERAL | null;
  readonly gate?: 'open' | 'checking' | 'changed' | 'failed';
}

function Screen({ approved = null, gate = 'open' }: ScreenProps) {
  const { button, line } = useEasyApplyFill({
    url: 'https://www.linkedin.com/jobs/view/777',
    payload: () => ({ fields: [], answers: [] }),
    primary: true,
    onSent: () => undefined,
    resume: { vacancyId: 'v1', approved, gate, onRetry: () => undefined },
  });
  return (
    <div>
      {button}
      {line}
    </div>
  );
}

let view: Mounted | null = null;
const text = () => view!.container.textContent ?? '';
const press = async (label: string) => {
  click(
    [...view!.container.querySelectorAll('button')].find((item) => item.textContent === label)!,
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

beforeEach(() => {
  vi.resetAllMocks();
  api.takeLinkedinByHand.mockResolvedValue('taken');
  desktop.runEasyApplyInSession.mockResolvedValue({
    outcome: 'ready',
    failureCode: null,
    missing: 0,
  });
  view = mount(<Screen />);
});
afterEach(() => view?.unmount());

describe('B922: LinkedIn рукой после автоотклика', () => {
  it('обычная первая отправка: ни вопроса, ни отметки о повторе', async () => {
    await press('Ответить в LinkedIn');
    desktop.runEasyApplyInSession.mockResolvedValue({
      outcome: 'sent',
      failureCode: null,
      missing: 0,
    });
    await press('Отправить в LinkedIn');
    expect(api.takeLinkedinByHand.mock.calls).toEqual([
      ['v1', false],
      ['v1', false],
    ]);
    expect(text()).not.toContain('Отправить снова');
  });

  it('автоотклик не подтверждён: форма открывается только после «Не ушёл»', async () => {
    api.takeLinkedinByHand.mockResolvedValueOnce('unknown');
    await press('Ответить в LinkedIn');
    expect(text()).toContain('LinkedIn не подтвердил отклик. Проверьте его на LinkedIn.');
    expect(text()).not.toContain('Ответить в LinkedIn');
    expect(desktop.runEasyApplyInSession).not.toHaveBeenCalled();
    await press('Отправить снова');
    expect(text()).toContain('Отклик точно не ушёл?');
    await press('Не ушёл');
    expect(api.takeLinkedinByHand).toHaveBeenLastCalledWith('v1', true);
    expect(desktop.runEasyApplyInSession).toHaveBeenCalledOnce();
    // Тот же отклик: на «Отправить» второй раз не спрашиваем.
    await press('Отправить в LinkedIn');
    expect(api.takeLinkedinByHand).toHaveBeenLastCalledWith('v1', true);
    expect(desktop.runEasyApplyInSession).toHaveBeenCalledTimes(2);
  });

  it('приложение уже отправляет эту вакансию: форма не открывается', async () => {
    api.takeLinkedinByHand.mockResolvedValueOnce('running');
    await press('Ответить в LinkedIn');
    expect(desktop.runEasyApplyInSession).not.toHaveBeenCalled();
    expect(text()).not.toContain('Отправить снова');
  });
});

it('одобренное резюме не прочиталось: форма LinkedIn без него не заполняется', async () => {
  facts.loadAtsFacts.mockResolvedValue({ fullName: 'Мила Пример' });
  facts.loadAtsResume.mockRejectedValue(new Error('404'));
  view!.unmount();
  view = mount(<Screen approved={GENERAL} />);
  await press('Ответить в LinkedIn');
  expect(facts.loadAtsResume).toHaveBeenCalledWith('v1', GENERAL, 'Мила Пример');
  expect(api.takeLinkedinByHand).not.toHaveBeenCalled();
  expect(desktop.runEasyApplyInSession).not.toHaveBeenCalled();
  expect(text()).toContain('Не удалось собрать резюме');
});

it.each(['changed', 'checking', 'failed'] as const)(
  'резюме %s: «Ответить в LinkedIn» не нажать',
  async (gate) => {
    view!.unmount();
    view = mount(<Screen approved={GENERAL} gate={gate} />);
    await press('Ответить в LinkedIn');
    expect(desktop.runEasyApplyInSession).not.toHaveBeenCalled();
    expect(text().includes('Сначала одобрите резюме')).toBe(gate === 'changed');
  expect(text().includes('Резюме не собралось.')).toBe(gate === 'failed');
  },
);
