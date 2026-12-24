import { describe, expect, it } from 'vitest';
import { sameCareerRole } from './careerRoleKey';
import { hasItSignal } from './techDirectorSignal';
import { rulesParse } from './titleParse/rulesParse';

// B941: названия и требования взяты из вакансий, скрытых на проде 24.12.
describe('B941: ИТ, названное словами целиком', () => {
  it.each([
    'IT Head',
    'Dir Information Technology',
    'Head of Information Technology Department',
    'Head of Information Technology | Commodity Trading',
    'Vice President, Information Technology',
    'AVP Information Technology',
    'Руководитель отдела информационных технологий',
    'Заместитель руководителя департамента информационных технологий',
    'Начальник отдела информационных технологий и цифровой трансформации',
    'Руководитель центра развития ИТ-инфраструктуры',
    'Руководитель направления по сопровождению ИТ-инфраструктуры',
    'Руководитель отдела инфраструктуры',
    'Руководитель отдела вычислительной инфраструктуры',
    'Руководитель управления информационных систем',
    'Stream Head IT Service Management',
    'Group Information Technology Director',
  ])('«%s» — функция it-ops', (title) => {
    expect(rulesParse(title).functions).toContain('it-ops');
  });

  it.each([
    'Vice President of Engineering',
    'AVP, Engineering',
    'Руководитель направления разработки',
  ])('«%s» — функция eng-mgmt', (title) => {
    expect(rulesParse(title).functions).toContain('eng-mgmt');
  });

  it('такая вакансия относится к выбранной ИТ-роли', () => {
    expect(
      sameCareerRole('Руководитель отдела информационных технологий', 'Head of IT Infrastructure'),
    ).toBe(true);
    expect(sameCareerRole('Vice President, Information Technology', 'VP of IT Operations')).toBe(
      true,
    );
  });

  it.each([
    'Руководитель направления слаботочных систем (проектирование)',
    'Руководитель отдела исследований и разработки',
    'Руководитель направления по архитектуре бизнес-процессов',
    'Начальник сектора инновационной инфраструктуры',
  ])('«%s» не становится ИТ', (title) => {
    expect(rulesParse(title).functions).not.toContain('it-ops');
  });
});

describe('B941: CTO отдельной частью названия', () => {
  it.each([
    'Architect / CTO',
    'Applied AI Co-Founder / CTO (100 % remote) (m/f/d)',
    'Principal Mulesoft Architect, co-CTO',
    'HealthTech Co-Founder / CPTO (100 % remote) (m/f/d)',
  ])('«%s» относится к Chief Technology Officer', (title) => {
    expect(sameCareerRole(title, 'Chief Technology Officer')).toBe(true);
  });

  it.each(['Chief of Staff to CTO', 'Forward Deployed Engineer (FDE) / Field CTO'])(
    '«%s» — не CTO',
    (title) => {
      expect(sameCareerRole(title, 'Chief Technology Officer')).toBe(false);
    },
  );

  it('CTO в названии не даёт другую роль первого лица', () => {
    expect(sameCareerRole('Architect / CTO', 'Chief Information Officer')).toBe(false);
  });
});

describe('B941: Chief Transformation Officer — директор по трансформации', () => {
  it('относится к Transformation Director', () => {
    expect(
      sameCareerRole('Chief Transformation Officer, AI Integration', 'Transformation Director'),
    ).toBe(true);
    expect(sameCareerRole('Chief Transformation Officer', 'Chief Technology Officer')).toBe(false);
  });
});

describe('B941: ИТ в требованиях «Технического директора»', () => {
  const texts = (...items: string[]) => items.map((text) => ({ text }));

  it('цифровые продукты в финтехе — ИТ', () => {
    const fintech = texts(
      'От 5 лет в финтехе',
      'Особенно релевантен опыт разработки цифровых продуктов для брокерских компаний',
    );
    expect(hasItSignal(fintech, 'Технический директор (CTO)')).toBe(true);
  });

  it('оператор связи с сетями Ethernet и Cisco — ИТ', () => {
    const isp = texts(
      'Уверенные навыки работы с коммутаторами Ethernet и базовое понимание маршрутизации IP-сетей',
      'Практический опыт работы с оборудованием Cisco, Eltex, D-Link',
    );
    expect(hasItSignal(isp, 'Технический директор (CTO)')).toBe(true);
  });

  it('светотехническое производство — не ИТ', () => {
    const plant = texts(
      'Руководство конструкторским, технологическим подразделением на производственном предприятии',
      'Опыт в светотехнике, электротехнике или другом серийном производстве технических изделий',
      'Поддерживать актуальность КД, ТД и спецификаций в учётной системе',
    );
    expect(hasItSignal(plant, 'Технический директор (CTO)')).toBe(false);
  });
});

describe('B941: поддержка, разработка и ИИ, названные словами целиком', () => {
  it.each([
    ['VP, Global Support', 'support'],
    ['Head of Customer Services (Fin Tech)', 'support'],
    ['Director of Customer Experience', 'support'],
    ['Director, Support Engineering', 'support'],
    ['Руководитель направления (разработка ПО)', 'eng-mgmt'],
    ['Руководитель отдела развития искусственного интеллекта', 'ai-ml'],
  ])('«%s» — %s', (title, code) => {
    expect(rulesParse(title).functions).toContain(code);
  });
});

describe('B941: те же слова в чужой должности', () => {
  it.each([
    'Менеджер по продажам IT-решений',
    'Руководитель продаж ИТ-направления',
    'Рекрутер IT-направления',
    'IT Head Hunter',
    'Преподаватель информационных технологий',
    'Information Technology Teacher',
    'Юрист в сфере информационных технологий',
    'Руководитель отдела защиты информационных систем и ИТ-инфраструктуры',
    'Руководитель направления по защите сетевой инфраструктуры',
    'Head of Customer Acquisition',
  ])('«%s» не становится ИТ-эксплуатацией', (title) => {
    expect(rulesParse(title).functions).not.toContain('it-ops');
  });

  it.each([
    'Директор направления разработки месторождений',
    'Руководитель направления разработки новых продуктов',
    'Руководитель направления разработки бизнеса',
  ])('«%s» — не руководство разработкой', (title) => {
    expect(rulesParse(title).functions).not.toContain('eng-mgmt');
  });

  it('компания Pon в требованиях — не признак ИТ', () => {
    expect(
      hasItSignal(
        [{ text: 'Опыт работы в Pon' }, { text: 'Знание Cisco' }],
        'Технический директор',
      ),
    ).toBe(false);
  });
});
