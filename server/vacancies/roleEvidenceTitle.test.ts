import { describe, expect, it } from 'vitest';
import { resolveCampaign } from './campaign';
import { jobTitleOfRoleFact } from './roleEvidenceTitle';

describe('B811: роль поиска — должность без компании и дат', () => {
  it.each([
    ['Глава практики — Rekru (2021 — наст. время)', 'Глава практики'],
    ['Коммерческий директор — HireDesk (2021 — 2023)', 'Коммерческий директор'],
    ['Product Manager — Acme (2021-03 — 2023-08)', 'Product Manager'],
    ['Начальник цеха (2013 – 2015)', 'Начальник цеха'],
    ['Руководитель отдела — ООО «Ромашка (РФ)» (2019 - ?)', 'Руководитель отдела'],
    ['Директор — заместитель гендиректора — Rekru (2015 — 2016)', 'Директор — заместитель гендиректора'],
    ['Роль не названа — Rekru (2015 — 2016)', ''],
    ['Роль не названа — Rekru', ''],
    ['Role not specified — Rekru (2015 — present)', ''],
    ['Руководитель проекта (Форум 2014)', 'Руководитель проекта (Форум 2014)'],
    ['Внедрял ITIL — это был большой путь.', 'Внедрял ITIL — это был большой путь.'],
  ])('%s', (statement, title) => {
    expect(jobTitleOfRoleFact(statement)).toBe(title);
  });

  it('длинная незакрытая скобка с цифрами разбирается сразу', () => {
    const started = performance.now();
    jobTitleOfRoleFact(`(${'1'.repeat(20_000)}`);
    jobTitleOfRoleFact(`(${'1 — '.repeat(5_000)}`);
    expect(performance.now() - started).toBeLessThan(200);
  });

  it('должность из записи об опыте важнее строки факта', () => {
    expect(jobTitleOfRoleFact('Аналитик — Rekru', 'Аналитик')).toBe('Аналитик');
    expect(jobTitleOfRoleFact('Аналитик — Rekru (2015 — 2016)', '  ')).toBe('Аналитик');
  });

  it('кампания из профиля называет должности', () => {
    const fact = { domain: 'role-evidence', kind: 'fact', status: 'confirmed' } as const;
    const { roles } = resolveCampaign({
      memory: [
        { ...fact, statement: 'Глава практики — Rekru (2021 — наст. время)' },
        { ...fact, statement: 'Глава практики — HireDesk (2019 — 2021)' },
        { ...fact, statement: 'Аналитик — Rekru', jobTitle: 'Аналитик' },
      ],
      profileRegions: [],
      explicit: null,
    });
    expect(roles).toEqual({ value: ['Глава практики', 'Аналитик'], origin: 'profile' });
  });
});
