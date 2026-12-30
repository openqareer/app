import { describe, expect, it } from 'vitest';
import { titleMatchesRole } from './vacancyRoleTitleMatch';

describe('titleMatchesRole (B248)', () => {
  it('matches when the title contains the whole role phrase', () => {
    expect(titleMatchesRole('VP Technology Ops, EMEA', 'VP Technology Ops')).toBe(true);
  });

  it('matches when the role contains the whole title', () => {
    expect(titleMatchesRole('Chief Operating Officer', 'Chief Operating Officer, Global')).toBe(
      true,
    );
  });

  it('matches on at least two shared words without an exact substring', () => {
    expect(
      titleMatchesRole('Chief Operating Officer, VP Technology Ops', 'VP Technology Ops'),
    ).toBe(true);
  });

  it('does not match on a single shared word', () => {
    expect(titleMatchesRole('Technology Recruiter', 'VP Technology Ops')).toBe(false);
  });

  it('is case- and punctuation-insensitive', () => {
    expect(titleMatchesRole('vp technology-ops', 'VP TECHNOLOGY OPS')).toBe(true);
  });

  it('returns false for a blank role instead of matching everything', () => {
    expect(titleMatchesRole('VP Technology Ops', '   ')).toBe(false);
  });

  it('B766: роль совпадает только целыми словами — «CTO» не внутри «Director»', () => {
    expect(titleMatchesRole('Director of Customer Success', 'CTO')).toBe(false);
    expect(titleMatchesRole('Director, Pharmacovigilance Operations', 'CTO')).toBe(false);
    for (const title of [
      'Director of Field Operations',
      'Field Operations Director',
      'Director, Field Operations (EMEA)',
      'VP Field Operations',
    ]) {
      expect(titleMatchesRole(title, 'CTO')).toBe(false);
      expect(titleMatchesRole(title, 'Chief Technology Officer')).toBe(false);
    }
    expect(titleMatchesRole('Технический директор / Tech lead / CTO', 'CTO')).toBe(true);
    expect(titleMatchesRole('CTO', 'Chief Technology Officer CTO')).toBe(true);
    // Два общих слова — тоже целые слова: «ops» не находится в «Operations».
    expect(titleMatchesRole('Head of Development Operations', 'VP Development Ops')).toBe(false);
    expect(titleMatchesRole('Head of IT', 'Head of IT Operations')).toBe(true);
  });

  it('B766: слова должности роль не сводят — CTO, COO, CCO, CISO и CFO разные', () => {
    for (const title of [
      'Chief Operating Officer',
      'Landscaping Chief Operating Officer',
      'Chief Customer Officer',
      'Chief Client Officer',
      'Chief Information Security Officer',
      'Chief Financial Officer',
    ])
      expect(titleMatchesRole(title, 'Chief Technology Officer')).toBe(false);
    expect(titleMatchesRole('Head of Sales', 'Head of Engineering')).toBe(false);
    expect(titleMatchesRole('Директор по продажам', 'Директор по ИТ')).toBe(false);
  });

  it('B766: общая функция роль по-прежнему сводит', () => {
    for (const title of [
      'Chief Product & Technology Officer',
      'Group Chief Technology Officer, EMEA',
      'Chief Information & Technology Officer',
      'Chief Technical Officer And Head Of Operations',
    ])
      expect(titleMatchesRole(title, 'Chief Technology Officer')).toBe(true);
    expect(titleMatchesRole('Head of Artificial Intelligence', 'Head of AI')).toBe(true);
    expect(titleMatchesRole('Head of Information Technology', 'Head of IT')).toBe(true);
    expect(titleMatchesRole('Vice President of Engineering', 'VP of Engineering')).toBe(true);
    expect(titleMatchesRole('Engineering Director', 'Director of Engineering')).toBe(true);
  });
});

describe('B983: роль head и выше не берёт младшую должность по словам', () => {
  it.each([
    ['Менеджер по закупкам', 'Вице-президент по закупкам'],
    ['Специалист по закупкам и складскому учёту (1С)', 'Директор по закупкам'],
    ['Менеджер по продажам', 'Вице-президент по продажам'],
    ['Менеджер по персоналу', 'Директор по персоналу'],
    ['Менеджер по логистике', 'Руководитель отдела по логистике'],
    ['Ассистент по интернет-маркетингу', 'Директор по маркетингу'],
    ['Manager of Procurement', 'Vice President of Procurement'],
    ['Manager of Marketing Analytics', 'VP of Marketing'],
    ['Financial Analyst, Center of Finance', 'Head of Finance'],
    // Вторая правка: «ведущий/старший/главный» младшую должность руководящей не делают.
    ['Старший менеджер по закупкам', 'Директор по закупкам'],
    ['Ведущий специалист по закупкам', 'Директор по закупкам'],
    ['Главный специалист по закупкам', 'Вице-президент по закупкам'],
    ['Senior Manager of Marketing', 'VP of Marketing'],
    ['Lead Engineer of Platform', 'Head of Platform'],
  ])('не совпадает: %s / %s', (title, role) => {
    expect(titleMatchesRole(title, role)).toBe(false);
  });

  it.each([
    // Нет слова младшей должности — уровень неизвестен, совпадение остаётся.
    ['AVP of Procurement', 'Vice President of Procurement'],
    ['Head of Marketing', 'VP of Marketing'],
    ['Director of Procurement', 'Head of Procurement'],
    ['Начальник отдела закупок', 'Руководитель отдела закупок'],
    // Есть и младшее, и старшее слово.
    // Старшее слово руководящей должности рядом с младшим.
    ['Директор по закупкам / менеджер', 'Вице-президент по закупкам'],
    ['Главный инженер по эксплуатации зданий', 'Директор по эксплуатации зданий'],
    ['Главный бухгалтер по расчетам с поставщиками', 'Директор по расчетам с поставщиками'],
    ['Head of Product, Business Analyst of Finance', 'Head of Finance'],
    // Управляющие должности.
    ['General Manager of Marketing', 'VP of Marketing'],
    ['Country Manager, Head of Sales', 'VP of Sales'],
    ['Country Manager of Sales', 'Director of Sales'],
    ['Управляющий менеджер по продажам', 'Директор по продажам'],
    // Младшая роль при руководителе — не руководящая: правило к ней не относится.
    ['Ассистент по работе с руководством', 'Ассистент директора по работе с клиентами'],
    ['Business Analyst, Office Operations', 'Business Analyst to Chief Operations Officer'],
  ])('совпадает: %s / %s', (title, role) => {
    expect(titleMatchesRole(title, role)).toBe(true);
  });

  it('роли младше head сводятся как раньше', () => {
    expect(titleMatchesRole('Менеджер по закупкам', 'Специалист по закупкам')).toBe(true);
    expect(titleMatchesRole('Manager of Procurement', 'Procurement Manager of Goods')).toBe(true);
    expect(titleMatchesRole('Специалист по закупкам', 'Руководитель группы по закупкам')).toBe(
      true,
    );
    expect(titleMatchesRole('Менеджер по закупкам', 'Руководитель проектов по закупкам')).toBe(
      true,
    );
  });
});

describe('B983: сокращения руководящих названий', () => {
  it.each([
    ['Dir. of Procurement', 'Director of Procurement'],
    ['Dir, Marketing Analytics', 'Director of Marketing Analytics'],
    ['Sr. Director of Procurement', 'Senior Director of Procurement'],
    ['Assistant Vice President of Procurement', 'AVP of Procurement'],
  ])('совпадает: %s / %s', (title, role) => {
    expect(titleMatchesRole(title, role)).toBe(true);
  });

  it('роль AVP и Dir — руководящая: менеджера по словам не берёт', () => {
    expect(titleMatchesRole('Manager of Procurement', 'Assistant Vice President of Procurement')).toBe(
      false,
    );
    expect(titleMatchesRole('Manager of Procurement', 'Sr. Dir. of Procurement')).toBe(false);
  });
});
