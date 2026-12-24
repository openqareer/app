import { describe, expect, it } from 'vitest';
import { sameCareerRole } from './careerRoleKey';
import { hasItSignal } from './techDirectorSignal';
import { rulesParse } from './titleParse/rulesParse';
import { evaluateSemanticRole } from './vacancyMatcher';

/** B941: названия из выдачи прода, которые подбор VP по ИТ отсеивал как чужие. */
const OWNER_FUNCTIONS = ['eng-mgmt', 'ops', 'it-ops', 'support', 'ai-ml', 'consulting'] as const;
const OWNER_ROLES = [
  'VP of IT Operations',
  'Head of IT Infrastructure',
  'Chief Technology Officer',
];

describe('rulesParse: руководящие названия ИТ без функции (B941)', () => {
  it.each([
    ['Vice President, Information Technology', 'it-ops'],
    ['VP, IT & Corporate Technology', 'it-ops'],
    ['IT Head', 'it-ops'],
    ['Head of Information Technology Department', 'it-ops'],
    ['Руководитель отдела информационных технологий', 'it-ops'],
    ['Руководитель ИТ направления', 'it-ops'],
    ['Руководитель IT-направления', 'it-ops'],
    ['Руководитель управления информационных систем', 'it-ops'],
    ['Group Information Technology Director', 'it-ops'],
    ['Руководитель центра развития ИТ-инфраструктуры', 'it-ops'],
    ['Руководитель направления сетевой инфраструктуры', 'it-ops'],
    ['Руководитель направления (разработка ПО)', 'eng-mgmt'],
    ['Director, Support Engineering', 'support'],
    ['WattBridge – Vice President of Engineering', 'eng-mgmt'],
    ['AVP, Engineering', 'eng-mgmt'],
    ['Руководитель отдела разработки ПО', 'eng-mgmt'],
    ['Руководитель управления проектирования и разработки ИТ-решений', 'eng-mgmt'],
    ['VP, Global Support', 'support'],
    ['Head of Customer Services (Fin Tech)', 'support'],
    ['Director of Customer Experience', 'support'],
    ['Руководитель отдела развития искусственного интеллекта', 'ai-ml'],
  ])('%s — %s', (title, code) => {
    expect(rulesParse(title).functions).toContain(code);
    expect(evaluateSemanticRole(OWNER_FUNCTIONS, 'vp', title, OWNER_ROLES).roleMatch).not.toBe(
      'none',
    );
  });

  it.each([
    'Руководитель направления разработки бизнес-процессов',
    'Начальник участка электроснабжения',
    'Руководитель отдела защиты персональных данных',
    'Head of Customer Acquisition',
  ])('%s в функции ИТ не попадает', (title) => {
    const { functions } = rulesParse(title);
    expect(functions).not.toContain('it-ops');
    expect(functions).not.toContain('eng-mgmt');
    expect(functions).not.toContain('support');
  });
});

describe('CTO, названный отдельной частью названия (B941)', () => {
  it.each(['Applied AI Co-Founder / CTO (100 % remote) (m/f/d)', 'Architect / CTO'])(
    '%s — роль CTO',
    (title) => {
      expect(sameCareerRole(title, 'Chief Technology Officer')).toBe(true);
    },
  );

  it.each(['Chief of Staff to CTO', 'Forward Deployed Engineer (FDE) / Field CTO'])(
    '%s — не роль CTO',
    (title) => {
      expect(sameCareerRole(title, 'Chief Technology Officer')).toBe(false);
    },
  );
});

describe('признак ИТ у «Технический директор» (B941)', () => {
  const texts = (...items: string[]) => items.map((text) => ({ text }));

  it('финтех и цифровые продукты — ИТ', () => {
    const requirements = texts(
      'От 5 лет в финтехе',
      'Опыт разработки цифровых продуктов для банков',
    );
    expect(hasItSignal(requirements, 'Технический директор (CTO)')).toBe(true);
  });

  it('сети оператора связи — ИТ', () => {
    const requirements = texts(
      'Опыт с оборудованием Cisco и Eltex',
      'Маршрутизация IP-сетей, GPON',
    );
    expect(hasItSignal(requirements, 'Технический директор (CTO)')).toBe(true);
  });

  it('производство и маршрутизация перевозок — не ИТ', () => {
    const requirements = texts('Маршрутизация перевозок', 'Знание электрооборудования и ГОСТ');
    expect(hasItSignal(requirements, 'Технический директор')).toBe(false);
  });
});
