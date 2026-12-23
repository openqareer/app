// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { StartScreen } from './StartScreen';

const profile = vi.hoisted(() => ({ draft: null as object | null }));

vi.mock('../shell/Link', () => ({ Link: () => null }));
vi.mock('../../resume/resumeApi', async (original) => ({
  ...(await original<object>()),
  getResumeStudio: async () => ({ draft: profile.draft }),
}));
vi.mock('../profile/statusChoice', async (original) => ({
  ...(await original<object>()),
  changeStatus: vi.fn(async () => ({})),
}));
vi.mock('../profile/resumeImportStore', () => ({
  startResumeImport: vi.fn(),
  resetResumeImport: vi.fn(),
  useResumeImport: () => ({ step: 'idle' }),
}));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

async function chooseGoal(draft: object | null) {
  profile.draft = draft;
  const onFinish = vi.fn();
  view = mount(<StartScreen onGoalSaved={vi.fn()} onFinish={onFinish} />);
  const choose = [...view.container.querySelectorAll('button')].find((item) =>
    item.textContent?.includes('Выбрать цель'),
  )!;
  await act(async () => click(choose));
  return { onFinish, text: () => view!.container.textContent ?? '' };
}

describe('B877: после выбора цели резюме не просят второй раз', () => {
  it('резюме уже разобрано — сразу «Сегодня», без «Загрузить резюме»', async () => {
    const { onFinish, text } = await chooseGoal({ experience: [{ id: 'a' }] });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(text()).not.toContain('Загрузить резюме');
  });

  it('опыта ещё нет — шаг «Расскажите о своём опыте» остаётся', async () => {
    const { onFinish, text } = await chooseGoal(null);
    expect(onFinish).not.toHaveBeenCalled();
    expect(text()).toContain('Загрузить резюме');
  });
});
