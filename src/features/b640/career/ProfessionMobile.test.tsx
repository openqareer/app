// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import type { ProfessionData } from './professionPathApi';
import { ProfessionMobile } from './ProfessionMobile';

vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ search: '', navigate: () => undefined }),
}));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const text = (sampleSize: number): string => {
  const path = {
    state: 'ready',
    target: 'Продакт-менеджер',
    sampleSize,
    requirements: [{ name: 'Метрики продукта', vacancies: 7, inProfile: false }],
  } as unknown as Parameters<typeof ProfessionMobile>[0]['path'];
  view?.unmount();
  view = mount(
    <ProfessionMobile path={path} data={{ roles: null } as unknown as ProfessionData} />,
  );
  return view.container.textContent ?? '';
};

describe('B839: смена профессии на 390, склонение', () => {
  it.each([
    [41, '41 вакансия за месяц', 'из 41 вакансии'],
    [42, '42 вакансии за месяц', 'из 42 вакансий'],
    [118, '118 вакансий за месяц', 'из 118 вакансий'],
    [11, '11 вакансий за месяц', 'из 11 вакансий'],
  ])('%i', (count, total, share) => {
    const shown = text(count);
    expect(shown).toContain(total);
    expect(shown).toContain(share);
  });
});

describe('B839: career#smena на 390', () => {
  it('история, доход по ролям и отклики словами макета', () => {
    const path = {
      state: 'ready',
      target: 'Продакт-менеджер',
      sampleSize: 118,
      requirements: [],
      wage: { state: 'ready', min: 250_000, max: 350_000, sampleSize: 40 },
      responses: { sent: 2, invited: 0 },
      lowerIncome: null,
    } as unknown as Parameters<typeof ProfessionMobile>[0]['path'];
    const data = { roles: null, currentIncome: 270_000 } as unknown as ProfessionData;
    view?.unmount();
    view = mount(<ProfessionMobile path={path} data={data} />);
    const shown = view.container.textContent?.replace(/\s/gu, ' ') ?? '';
    for (const line of [
      'Пример из вашего опыта',
      'от 7 % меньше до 30 % больше, чем сейчас',
      'Отклики в новой роли',
      'Отправлено 2, приглашений пока нет',
    ])
      expect(shown).toContain(line);
  });
});

describe('B839: вопрос о доходе на 390', () => {
  const shown = (currentIncome: number): string => {
    const path = {
      state: 'ready',
      target: 'Продакт-менеджер',
      sampleSize: 118,
      requirements: [],
      wage: { state: 'ready', min: 250_000, max: 350_000, sampleSize: 40 },
      lowerIncome: null,
    } as unknown as Parameters<typeof ProfessionMobile>[0]['path'];
    const data = { roles: null, currentIncome } as unknown as ProfessionData;
    view?.unmount();
    view = mount(<ProfessionMobile path={path} data={data} />);
    return view.container.textContent?.replace(/\s/gu, ' ') ?? '';
  };

  it.each([240_000, 250_000])('низ вилки не ниже дохода %i — вопроса нет', (income) => {
    expect(shown(income)).not.toContain('Готовы на время перехода');
  });

  it('низ вилки ниже дохода — вопрос о нём, как в макете', () => {
    expect(shown(270_000)).toContain('Готовы на время перехода к доходу на 7 % ниже?');
  });
});
