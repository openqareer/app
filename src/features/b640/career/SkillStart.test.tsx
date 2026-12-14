// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { SkillStart } from './SkillStart';

vi.mock('../shell/ShellContext', () => ({ useShell: () => ({ navigate: () => undefined }) }));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

function show(failed: boolean, onRetry = vi.fn()) {
  view = mount(
    <SkillStart
      current={{ state: 'counting' }}
      busy={false}
      failed={failed}
      otherRoles={[]}
      onStart={vi.fn()}
      onRetry={onRetry}
    />,
  );
  return view.container;
}

describe('SkillStart: вакансии роли ещё считаются (B770)', () => {
  it('на месте строка «Считаем вакансии роли…», без кнопок: экран спрашивает сам', () => {
    const container = show(false);
    expect(container.textContent).toContain('Считаем вакансии роли…');
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('не досчитали за все попытки — обычная ошибка с повтором', () => {
    const onRetry = vi.fn();
    const container = show(true, onRetry);
    expect(container.textContent).toContain('Не удалось загрузить проверку навыков.');
    container.querySelector('button')?.click();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('SkillStart: роль проверить нельзя, 390 по макету', () => {
  const narrow = (current: Parameters<typeof SkillStart>[0]['current']) => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    view = mount(
      <SkillStart
        current={current}
        busy={false}
        failed={false}
        otherRoles={['Роль 2', 'Роль 3']}
        onStart={vi.fn()}
        onRetry={vi.fn()}
      />,
    );
    const links = [...view.container.querySelectorAll('a')];
    vi.unstubAllGlobals();
    return {
      title: view.container.querySelector('h2')?.textContent,
      links: links.map((link) => [link.textContent, link.getAttribute('href')]),
    };
  };
  const insufficient = (collecting: boolean) =>
    ({
      state: 'insufficient_requirements',
      roleTitle: 'CTO',
      sampleSize: 12,
      requirementCount: 1,
      collecting,
    }) as const;

  it('роль не выбрана', () => {
    expect(narrow({ state: 'role_not_selected' })).toEqual({
      title: 'Сначала выберите роль поиска',
      links: [['Выбрать роль', '/app/career?pick=1']],
    });
  });

  it('мало требований: одна карточка и «Выбрать другую роль» вместо кнопок по ролям', () => {
    expect(narrow(insufficient(false))).toEqual({
      title: 'Для этой роли проверки пока нет',
      links: [['Выбрать другую роль', '/app/career?pick=1']],
    });
  });

  it('требования собираются', () => {
    expect(narrow(insufficient(true))).toEqual({
      title: 'Требования роли ещё собираются',
      links: [],
    });
  });
});
