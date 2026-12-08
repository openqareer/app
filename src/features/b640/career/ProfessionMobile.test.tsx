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
  view = mount(<ProfessionMobile path={path} data={{ roles: null } as unknown as ProfessionData} />);
  return view.container.textContent ?? '';
};

describe('B839: смена профессии на 390, склонение', () => {
  it.each([
    [41, '41 вакансия профессии', 'из 41 вакансии'],
    [42, '42 вакансии профессии', 'из 42 вакансий'],
    [118, '118 вакансий профессии', 'из 118 вакансий'],
    [11, '11 вакансий профессии', 'из 11 вакансий'],
  ])('%i', (count, total, share) => {
    const shown = text(count);
    expect(shown).toContain(total);
    expect(shown).toContain(share);
  });
});
