// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import { nodeByCode } from '../routes';
import type { RolesData } from './careerApi';
import { CompareMobile } from './CompareMobile';
import { CompareView } from './CompareView';

vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ openConsultant: vi.fn(), navigate: vi.fn(), search: '' }),
}));
vi.mock('../today/useLoad', () => ({ useLoad: () => ({ state: 'loading' }) }));

let view: Mounted | null = null;
afterEach(() => view?.unmount());

const rows = ['A', 'B', 'C', 'D', 'E', 'F'].map((title) => ({
  id: title,
  title,
  label: `Роль ${title}`,
  wage: '220–300 тыс. ₽',
  origin: 'experience',
  confirms: null,
  confirmedNames: [],
  lacks: null,
  requirements: [],
  vacancies: null,
  check: title === 'B' ? { confirmed: 2, total: 5 } : null,
}));
const data = { rows, campaign: { roles: { value: [] } } } as unknown as RolesData;

describe('B839: career#rol-ne-vybrana на 390', () => {
  const open = () =>
    mount(<CompareMobile node={nodeByCode('s10')!} data={data} reload={() => undefined} />);

  it('тексты макета: заголовок, «Выбрано N», «Смотреть вакансии», помощь', () => {
    view = open();
    const text = view.container.textContent ?? '';
    for (const line of [
      'Кем вы можете работать',
      'Выбрано 1 роль',
      'Смотреть вакансии',
      'Ещё 3 роли по вашему профилю',
      'Не можете выбрать?',
      'Нет вашей роли?',
    ])
      expect(text).toContain(line);
  });

  it('две роли из остальных видны, «Ещё 1 роль» открывает все', () => {
    view = open();
    expect(view.container.querySelectorAll('input[type="checkbox"]')).toHaveLength(5);
    click(view.container.querySelector('.cm-all'));
    expect(view.container.querySelectorAll('input[type="checkbox"]')).toHaveLength(6);
  });

  it('в карточке роли — статус проверки и тихая ссылка на неё', () => {
    view = open();
    click(view.container.querySelector('[aria-label="Раскрыть: Роль A"]'));
    const link = () => view?.container.querySelector<HTMLAnchorElement>('.cm-more a');
    expect(view.container.querySelector('.cm-more')?.textContent).toContain('не начата');
    expect(link()?.textContent).toBe('Проверить навыки');
    expect(link()?.getAttribute('href')).toBe('/app/career/skills?role=A');
    expect(link()?.className).toContain('is-quiet');
  });

  it('роль проверена — «Проверить вторую роль» без названия роли (B764)', () => {
    view = open();
    click(view.container.querySelector('[aria-label="Раскрыть: Роль B"]'));
    const link = view.container.querySelector<HTMLAnchorElement>('.cm-more a');
    expect(view.container.querySelector('.cm-more')?.textContent).toContain('пройдена · 2 из 5');
    expect(link?.textContent).toBe('Проверить вторую роль');
    expect(link?.getAttribute('href')).toBe('/app/career/skills');
  });

  it('ролей нет — пустое состояние вместо вступления с пустым списком', () => {
    view = mount(
      <CompareView
        node={nodeByCode('s10')!}
        data={{ ...data, rows: [] }}
        reload={() => undefined}
      />,
    );
    const text = view.container.textContent ?? '';
    expect(text).toContain('Роли появятся после опыта');
    expect(text).not.toContain('Кем вы можете работать');
    expect(view.container.querySelector('.cm-dock')).toBeNull();
  });
});

// Проход на проде 25.12: ярлыки стояли по порядку колонок, «Выше зарплата» — у меньшей вилки.
describe('CompareView шире 390: ярлык роли по данным', () => {
  it('«Выше зарплата» у роли с большей вилкой, без превосходства — «Роль по опыту»', () => {
    const roles = [
      { ...rows[0], confirmedNames: ['x', 'y'], wageMax: 140, vacancies: 713 },
      { ...rows[1], confirmedNames: ['x'], wageMax: 140, vacancies: 653 },
      { ...rows[2], confirmedNames: ['x'], wageMax: 210, vacancies: 170 },
    ];
    const wide = { ...data, rows: roles } as unknown as RolesData;
    view = mount(<CompareView node={nodeByCode('s10')!} data={wide} reload={() => undefined} />);
    const badges = [...view.container.querySelectorAll('.cr-badge')].map((el) => el.textContent);
    expect(badges).toEqual(['Ближе всего к вашему опыту', 'Роль по опыту', 'Выше зарплата']);
  });
});
