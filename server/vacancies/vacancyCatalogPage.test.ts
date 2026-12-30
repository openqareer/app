import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildCatalogPage,
  catalogEntries,
  buildListingPage,
  buildVacancyDetail,
  CATALOG_PAGE_SIZE,
  closeDanglingParentheses,
  googleEmploymentType,
  readableSkill,
} from './vacancyCatalogPage';
import { renderVacancyDocument } from './vacancyCatalogDocument';
import type { UnifiedVacancy, VacancyCluster, VacancySalary } from '../domain/unifiedVacancy';

function cluster(overrides: Partial<VacancyCluster> = {}): VacancyCluster {
  return {
    id: 'board-1:cluster-1',
    canonicalTitle: 'Director, Privacy Legal',
    canonicalCompany: 'Reddit',
    canonicalLocation: 'San Francisco, USA',
    isRemote: false,
    descriptionSummary:
      'Мы ищем директора по правовым вопросам приватности. Он отвечает за политику данных, проверки и обучение команд.',
    skills: ['Privacy', 'GDPR'],
    primaryUrl: 'https://boards.greenhouse.io/reddit/jobs/1',
    sources: [
      {
        sourceType: 'json_api',
        sourceId: 'ats-reddit',
        sourceUrl: 'https://boards.greenhouse.io/reddit/jobs/1',
        observedAt: '2026-09-06T00:00:00.000Z',
      },
    ],
    firstObservedAt: '2026-09-01T00:00:00.000Z',
    lastSeenAt: '2026-09-06T00:00:00.000Z',
    status: 'active',
    vacanciesCount: 1,
    // A salary keeps the default card in the indexable set (seo/catalogIndexing).
    salary: { from: 200000, to: 300000, currency: 'RUB' },
    ...overrides,
  };
}

/** The fixture's dates are fresh at this moment: posted 5 days ago, seen today. */
const NOW = new Date('2026-09-06T12:00:00.000Z');

describe('страница публичного каталога вакансий (B209)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it('даёт адрес каждой вакансии: слаг роли, латинские слова или нейтральный (B897)', () => {
    const page = buildCatalogPage(
      [
        cluster(),
        cluster({ id: 'c2', canonicalTitle: 'Специалист по щебню', canonicalCompany: 'Карьер' }),
        cluster({ id: 'c3', canonicalTitle: 'Спам-аналитик / Spam analyst' }),
      ],
      1,
    );

    expect(page.total).toBe(3);
    const paths = page.entries.map((entry) => entry.path);
    expect(paths.find((path) => path.includes('director-privacy-legal-at-reddit-'))).toBeDefined();
    expect(paths.find((path) => /\/spam-analyst-at-reddit-[a-z0-9]+$/u.test(path))).toBeDefined();
    expect(paths.find((path) => /\/vacancy(-in-[a-z-]+)?-[a-z0-9]+$/u.test(path))).toBeDefined();
  });

  it('считает страницы по всему отобранному каталогу, а не по одной странице', () => {
    const many = Array.from({ length: CATALOG_PAGE_SIZE * 2 + 3 }, (_, index) =>
      cluster({ id: `c${index}`, canonicalTitle: `Data Analyst ${index}` }),
    );
    const page = buildCatalogPage(many, 2);

    expect(page.total).toBe(CATALOG_PAGE_SIZE * 2 + 3);
    expect(page.pageCount).toBe(3);
    expect(page.page).toBe(2);
    expect(page.entries).toHaveLength(CATALOG_PAGE_SIZE);
    expect(page.canonicalPath).toBe('/vacancies/page/2');
  });

  it('сводит страницу за пределами каталога к последней, а не к пустоте', () => {
    const page = buildCatalogPage([cluster()], 99);
    expect(page.page).toBe(1);
    expect(page.entries).toHaveLength(1);
  });

  it('печатает список как ItemList с хлебными крошками', () => {
    const page = buildCatalogPage([cluster()], 1);
    const types = page.jsonLd['@graph'].map((node) => node['@type']);
    expect(types).toContain('ItemList');
    expect(types).toContain('BreadcrumbList');
  });

  it.each(['src-himalayas-api', 'src-himalayas'])(
    'не даёт JobPosting карточке, в кластере которой есть %s, но оставляет её в индексе',
    (sourceId) => {
      const plain = cluster();
      const restricted = cluster({
        sources: [...plain.sources, { ...plain.sources[0]!, sourceId, sourceName: 'Himalayas' }],
      });

      const detail = buildVacancyDetail(restricted, undefined, undefined, NOW)!;

      expect(detail.indexable).toBe(true);
      expect(detail.jsonLd['@graph'].map((node) => node['@type'])).not.toContain('JobPosting');
      const html = renderVacancyDocument(detail);
      expect(html).not.toContain('JobPosting');
      expect(html).not.toContain('content="noindex');
    },
  );

  it('строит JobPosting со всеми полями, которые действительно известны', () => {
    const detail = buildVacancyDetail(cluster())!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;

    expect(posting).toMatchObject({
      title: 'Director, Privacy Legal',
      datePosted: '2026-09-01',
      hiringOrganization: { '@type': 'Organization', name: 'Reddit' },
      directApply: false,
    });
    expect(posting.description).toContain('директора');
    expect(posting.identifier).toMatchObject({ '@type': 'PropertyValue' });
  });

  /**
   * Кластер несёт только первые 300 знаков описания, и в разметку уходил
   * обрывок на полуслове. Поисковик требует, чтобы разметка совпадала с тем,
   * что видит читатель, поэтому полный текст идёт и в `JobPosting`, и на
   * страницу — одним и тем же значением.
   */
  it('не печатает имя частного лица ни в карточке, ни в разметке, ни в адресе (INC-023)', () => {
    const byName = buildVacancyDetail(cluster({ canonicalCompany: 'Иванова Мария Петровна' }))!;
    const byFlag = buildVacancyDetail(
      cluster({ canonicalCompany: 'Anna Smith', employerIsPerson: true }),
    )!;
    for (const detail of [byName, byFlag]) {
      expect(detail.entry.company).toBe('Частный работодатель');
      const graph = JSON.stringify(detail.jsonLd);
      expect(graph).not.toContain('Иванова');
      expect(graph).not.toContain('Smith');
      expect(graph).not.toContain('hiringOrganization');
    }
    expect(byFlag.entry.path).not.toContain('smith');
  });

  it('берёт полный текст вакансии, когда он известен', () => {
    const full = 'Полное описание вакансии. '.repeat(30);
    const detail = buildVacancyDetail(cluster(), full)!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;

    expect(detail.description).toBe(full.trim());
    expect(posting.description).toBe(`<p>${full.trim()}</p>`);
    expect(String(posting.description).length).toBeGreaterThan(300);
  });

  it('довольствуется сводкой, когда полного текста нет', () => {
    const detail = buildVacancyDetail(cluster())!;
    expect(detail.description).toBe(cluster().descriptionSummary);
    expect(buildVacancyDetail(cluster(), '   ')!.description).toBe(cluster().descriptionSummary);
  });

  it('не выдумывает поля, которых площадка не назвала', () => {
    const detail = buildVacancyDetail(cluster({ salary: undefined }))!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;

    expect(posting).not.toHaveProperty('employmentType');
    expect(posting).not.toHaveProperty('baseSalary');
    // validThrough — наш срок, а не поле площадки: последняя проверка + 30 дней.
    expect(posting.validThrough).toBe('2026-10-06T00:00:00.000Z');
  });

  it('берёт язык из букв текста работодателя, а смешанный текст оставляет без языка', () => {
    const russian = buildVacancyDetail(cluster())!;
    expect(russian.language).toBe('ru');
    const english = buildVacancyDetail(
      cluster(),
      'We are hiring a privacy counsel to own data policy and team training.',
    )!;
    expect(english.language).toBe('en');
    const mixed = buildVacancyDetail(
      cluster(),
      'Privacy counsel юрист по данным policy и обучение. '.repeat(3),
    )!;
    expect(mixed.language).toBeUndefined();
    expect(
      mixed.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting'),
    ).not.toHaveProperty('inLanguage');
  });

  it('не печатает нулевую зарплату и размечает baseSalary только с периодом', () => {
    expect(
      buildVacancyDetail(cluster({ salary: { from: 0, currency: 'USD' } }))!.entry.salaryLabel,
    ).toBeUndefined();
    const ranged = buildVacancyDetail(
      cluster({ salary: { from: 0, to: 150000, currency: 'RUR', period: 'month' } }),
    )!;
    expect(ranged.entry.salaryLabel).toBe('до 150\u00a0000 ₽ в месяц');
    const posting = ranged.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    // Google describes a range only with both bounds; «до X» stays in the visible text.
    expect(posting).not.toHaveProperty('baseSalary');
  });

  it('передаёт из источника вилку через minValue/maxValue, одно число через value', () => {
    const markup = (salary: VacancySalary) =>
      buildVacancyDetail(cluster({ salary }))!.jsonLd['@graph'].find(
        (node) => node['@type'] === 'JobPosting',
      )!.baseSalary;
    expect(markup({ from: 100, to: 200, currency: 'USD', period: 'month' })).toEqual({
      '@type': 'MonetaryAmount',
      currency: 'USD',
      value: { '@type': 'QuantitativeValue', minValue: 100, maxValue: 200, unitText: 'MONTH' },
    });
    expect(markup({ from: 150, to: 150, currency: 'USD', period: 'year' })).toEqual({
      '@type': 'MonetaryAmount',
      currency: 'USD',
      value: { '@type': 'QuantitativeValue', value: 150, unitText: 'YEAR' },
    });
    expect(markup({ from: 150, currency: 'USD', period: 'month' })).toBeUndefined();
  });

  it('карточка из вливания получает JobPosting без зарплаты, пока текст на месте', () => {
    const admitted = () => true;
    const text = 'Текст работодателя. '.repeat(10);
    const card = cluster({ salary: undefined, descriptionSummary: '' });
    const detail = buildVacancyDetail(card, text, undefined, undefined, undefined, admitted)!;
    expect(detail.indexable).toBe(true);
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    expect(posting).not.toHaveProperty('baseSalary');
    expect(buildVacancyDetail(card, text)!.indexable).toBe(false);
    expect(
      buildVacancyDetail(card, 'мало', undefined, undefined, undefined, admitted)!.indexable,
    ).toBe(false);
  });

  it('не размечает JobPosting карточку без работодателя (11.11: вилка не нужна)', () => {
    expect(buildVacancyDetail(cluster({ salary: undefined }))!.indexable).toBe(true);
    for (const overrides of [{ canonicalCompany: '' }]) {
      const detail = buildVacancyDetail(cluster(overrides))!;
      expect(detail.indexable).toBe(false);
      expect(detail.jsonLd['@graph'].map((node) => node['@type'])).toEqual(['BreadcrumbList']);
    }
  });

  it('не размечает JobPosting карточку старше окна публикации', () => {
    const detail = buildVacancyDetail(cluster(), undefined, undefined, new Date('2026-10-01'))!;
    expect(detail.indexable).toBe(false);
  });

  it('не размечает JobPosting карточку, у которой площадка не передала текст', () => {
    for (const descriptionSummary of ['', 'Бухгалтер']) {
      const detail = buildVacancyDetail(cluster({ descriptionSummary }))!;
      expect(detail.indexable).toBe(false);
      expect(detail.jsonLd['@graph'].map((node) => node['@type'])).toEqual(['BreadcrumbList']);
    }
  });

  describe('B904: разметка у каждой живой карточки с полным текстом', () => {
    const full = 'Обязанности, требования и условия работы целиком. '.repeat(12);
    const typesOf = (overrides: Partial<VacancyCluster>, text: string | undefined = full) =>
      buildVacancyDetail(cluster(overrides), text)!.jsonLd['@graph'].map((node) => node['@type']);

    it('не ждёт ни роли из справочника, ни очереди вливания, ни зарплаты', () => {
      const card = cluster({
        canonicalTitle: 'Специалист по щебню',
        descriptionSummary: '',
        salary: undefined,
      });
      const detail = buildVacancyDetail(card, full)!;
      expect(detail.indexable).toBe(false);
      const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
      expect(posting).toMatchObject({
        title: 'Специалист по щебню',
        hiringOrganization: { name: 'Reddit' },
      });
      expect(posting).not.toHaveProperty('baseSalary');
      expect(renderVacancyDocument(detail)).toContain('itemtype="https://schema.org/JobPosting"');
    });

    it.each<[string, Partial<VacancyCluster>]>([
      ['работодатель не назван', { canonicalCompany: '' }],
      ['работодатель — частное лицо', { employerIsPerson: true }],
      ['место не названо', { canonicalLocation: undefined }],
      ['удалёнка без страны кандидата', { isRemote: true, canonicalLocation: 'Remote' }],
      ['вакансию давно не видели', { lastSeenAt: '2026-08-01T00:00:00.000Z' }],
    ])('не размечает: %s', (_name, overrides) => {
      expect(typesOf(overrides)).not.toContain('JobPosting');
    });

    it('не размечает обрезанную выжимку вместо полного текста, а короткий целый текст размечает', () => {
      const cut = cluster({
        descriptionSummary: 'Текст вакансии обрывается. '.repeat(20).slice(0, 300),
      });
      const types = (card: VacancyCluster, text?: string) =>
        buildVacancyDetail(card, text)!.jsonLd['@graph'].map((node) => node['@type']);
      expect(types(cut)).not.toContain('JobPosting');
      expect(types(cut, full)).toContain('JobPosting');
      expect(types(cluster())).toContain('JobPosting');
    });
  });

  it('переводит вид занятости площадки в employmentType Google и не угадывает остальное', () => {
    expect(googleEmploymentType('FULL')).toBe('FULL_TIME');
    expect(googleEmploymentType('Part-time')).toBe('PART_TIME');
    expect(googleEmploymentType('PROJECT')).toBe('CONTRACTOR');
    expect(googleEmploymentType('Internship')).toBe('INTERN');
    expect(googleEmploymentType('Hybrid')).toBeUndefined();
    expect(googleEmploymentType(undefined)).toBeUndefined();
  });

  it('берёт validThrough из даты снятия, когда площадка её назвала', () => {
    const vacancy: UnifiedVacancy = {
      id: 'v1',
      fingerprint: 'f1',
      title: 'Director, Privacy Legal',
      company: 'Reddit',
      location: 'San Francisco, USA',
      isRemote: false,
      description: 'Мы ищем директора по приватности. '.repeat(4),
      requiredSkills: [],
      url: 'https://boards.greenhouse.io/reddit/jobs/1',
      provenance: {
        sourceType: 'json_api',
        sourceId: 'ats-reddit',
        sourceUrl: 'https://boards.greenhouse.io/reddit/jobs/1',
        observedAt: '2026-09-06T00:00:00.000Z',
      },
      publishedAt: '2026-09-01T00:00:00.000Z',
      status: 'active',
      archivedAt: '2026-09-20T00:00:00.000Z',
      employmentType: 'FULL',
    };
    const detail = buildVacancyDetail(cluster(), undefined, vacancy)!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting');
    expect(posting?.validThrough).toBe('2026-09-20T00:00:00.000Z');
    expect(posting?.employmentType).toBe('FULL_TIME');
  });

  it('называет удалённую вакансию удалённой так, как это понимает поисковик', () => {
    const detail = buildVacancyDetail(cluster({ isRemote: true, canonicalLocation: 'Germany' }))!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    expect(posting.jobLocationType).toBe('TELECOMMUTE');
  });

  it('не размечает удалённую вакансию без страны кандидата: Google считает её ошибкой', () => {
    // 03.11 GSC: «Missing field applicantLocationRequirements». Без страны
    // TELECOMMUTE недопустим, а без него нужен адрес, которого нет.
    const detail = buildVacancyDetail(cluster({ isRemote: true, canonicalLocation: undefined }))!;
    expect(detail.indexable).toBe(true);
    expect(detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')).toBeUndefined();
  });

  it('берёт макрорегион из названия, когда площадка не дала места (wagmo, LATAM)', () => {
    const detail = buildVacancyDetail(
      cluster({
        isRemote: true,
        canonicalLocation: undefined,
        canonicalTitle: 'Senior Software Engineer LATAM',
      }),
    )!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    expect(posting.jobLocationType).toBe('TELECOMMUTE');
    expect(posting.applicantLocationRequirements).toEqual(
      expect.arrayContaining([{ '@type': 'Country', name: 'BR' }]),
    );
  });

  it('перечисляет все страны, которые назвала площадка', () => {
    const detail = buildVacancyDetail(
      cluster({ isRemote: true, canonicalLocation: 'Poland; Portugal' }),
    )!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    expect(posting.applicantLocationRequirements).toEqual([
      { '@type': 'Country', name: 'PL' },
      { '@type': 'Country', name: 'PT' },
    ]);
  });

  it.each([
    ['Director, Privacy Legal', /^\/vacancies\/job\/director-privacy-legal-at-reddit-[a-z0-9]+$/u],
    ['Спам-аналитик / Spam analyst', /^\/vacancies\/job\/spam-analyst-at-reddit-[a-z0-9]+$/u],
    ['Специалист по щебню', /^\/vacancies\/job\/vacancy(-in-[a-z-]+)?-at-reddit-[a-z0-9]+$/u],
  ])('у вакансии «%s» страница есть, адрес уровня по правилу B897', (canonicalTitle, expected) => {
    const detail = buildVacancyDetail(cluster({ canonicalTitle }));
    expect(detail).not.toBeNull();
    expect(detail!.entry.path).toMatch(expected);
  });

  it.each([
    { from: 65, to: 90, currency: 'USD' },
    { from: 70000, to: 115000, currency: 'USD' },
    { from: 200000, to: 300000, currency: 'RUB' },
  ])('не угадывает период оплаты по величине или валюте: %j', (salary) => {
    const detail = buildVacancyDetail(
      cluster({ salary }),
      'Compensation: $65–$90 per hour based upon experience. '.repeat(10),
    )!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    expect(posting).not.toHaveProperty('baseSalary');
    expect(detail.entry.salaryLabel).toContain(salary.from.toLocaleString('ru-RU'));
    expect(detail.entry.salaryLabel).toContain(salary.to.toLocaleString('ru-RU'));
    expect(detail.description).toContain('per hour');
  });

  it.each(['United States', 'USA', 'US', 'Россия', 'Germany'])(
    'не выдаёт страну %s за город удалённой вакансии',
    (canonicalLocation) => {
      const detail = buildVacancyDetail(cluster({ canonicalLocation, isRemote: true }))!;
      const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
      expect(posting).not.toHaveProperty('jobLocation');
      expect(posting.jobLocationType).toBe('TELECOMMUTE');
      expect(posting.applicantLocationRequirements).toMatchObject({ '@type': 'Country' });
    },
  );

  it('сохраняет реальный город и страну гибридной вакансии', () => {
    const detail = buildVacancyDetail(
      cluster({ canonicalLocation: 'Berlin, Germany', isRemote: true }),
    )!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    expect(posting.jobLocation).toMatchObject({
      address: { addressLocality: 'Berlin, Germany', addressCountry: 'DE' },
    });
    expect(posting.applicantLocationRequirements).toEqual({ '@type': 'Country', name: 'DE' });
  });

  const postingOf = (overrides: Partial<VacancyCluster>) =>
    buildVacancyDetail(cluster(overrides))!.jsonLd['@graph'].find(
      (node) => node['@type'] === 'JobPosting',
    );

  it('B991: офисная вакансия со страной отдаёт addressCountry', () => {
    expect(postingOf({ canonicalLocation: 'Berlin, DE' })?.jobLocation).toMatchObject({
      address: { addressCountry: 'DE' },
    });
  });

  it('B991: офисная вакансия без страны не отдаёт JobPosting, страница индексируется', () => {
    const detail = buildVacancyDetail(cluster({ canonicalLocation: 'Smalltown, SC' }))!;
    expect(detail.jsonLd['@graph'].some((node) => node['@type'] === 'JobPosting')).toBe(false);
    expect(detail.indexable).toBe(
      buildVacancyDetail(cluster({ canonicalLocation: 'Berlin, DE' }))!.indexable,
    );
  });

  it('B991: удалённая без страны места отдаёт страны кандидата без jobLocation', () => {
    const posting = postingOf({ canonicalLocation: 'United States; Germany', isRemote: true })!;
    expect(posting).not.toHaveProperty('jobLocation');
    expect(posting.jobLocationType).toBe('TELECOMMUTE');
    expect(posting.applicantLocationRequirements).toHaveLength(2);
  });

  it('B991: с выключенным ключом разметка как раньше', () => {
    vi.stubEnv('OPENQAREER_PLACE_COUNTRY', 'off');
    expect(postingOf({ canonicalLocation: 'Smalltown, SC' })?.jobLocation).toMatchObject({
      address: { addressCountry: 'SC' },
    });
    vi.unstubAllEnvs();
  });

  it('печатает одностороннюю вилку словами «от» и «до»', () => {
    const from = buildVacancyDetail(cluster({ salary: { from: 150000, currency: 'RUB' } }))!;
    const to = buildVacancyDetail(cluster({ salary: { to: 90000 } }))!;
    // `toLocaleString('ru-RU')` разделяет разряды неразрывным пробелом —
    // сравниваем с тем же форматированием, а не с набранным руками.
    expect(from.entry.salaryLabel).toBe(`от ${(150000).toLocaleString('ru-RU')} ₽ в месяц`);
    expect(to.entry.salaryLabel).toBe(`до ${(90000).toLocaleString('ru-RU')} в месяц`);
  });

  it('не выдаёт вилкой пустой объект оплаты', () => {
    const detail = buildVacancyDetail(cluster({ salary: { gross: true } }))!;
    expect(detail.entry.salaryLabel).toBeUndefined();
  });

  it('сохраняет одностороннюю вилку в карточке без неподтверждённого baseSalary', () => {
    const detail = buildVacancyDetail(cluster({ salary: { from: 150000 } }))!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    expect(detail.entry.salaryLabel).toBe(`от ${(150000).toLocaleString('ru-RU')} в месяц`);
    expect(posting).not.toHaveProperty('baseSalary');
  });

  it('пустой каталог — одна страница, а не ноль', () => {
    const page = buildCatalogPage([], 1);
    expect(page.pageCount).toBe(1);
    expect(page.total).toBe(0);
    expect(page.nextPath).toBeUndefined();
    expect(page.previousPath).toBeUndefined();
  });

  it('на последней странице нет ссылки вперёд, на первой — назад', () => {
    const many = Array.from({ length: CATALOG_PAGE_SIZE + 1 }, (_, index) =>
      cluster({ id: `c${index}`, canonicalTitle: `Data Analyst ${index}` }),
    );
    expect(buildCatalogPage(many, 1).previousPath).toBeUndefined();
    expect(buildCatalogPage(many, 2).nextPath).toBeUndefined();
    expect(buildCatalogPage(many, 2).previousPath).toBe('/vacancies');
  });

  it('не печатает навыки в разметке, когда площадка их не назвала', () => {
    const detail = buildVacancyDetail(cluster({ skills: [] }))!;
    const posting = detail.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;
    expect(posting).not.toHaveProperty('skills');
  });
  it('B889: дата из будущего не поднимает вакансию, не печатается на странице и в JobPosting', () => {
    const ahead = cluster({
      id: 'c-ahead',
      canonicalTitle: 'Mine Planner',
      canonicalCompany: 'Agnico Eagle',
      firstObservedAt: '2026-12-26T00:00:00.000Z',
      lastSeenAt: '2026-09-06T00:00:00.000Z',
    });
    const [entry] = catalogEntries([ahead]);
    // Берётся самое раннее наблюдение источника: известный нам момент первого появления.
    expect(entry?.publishedAt).toBe('2026-09-06T00:00:00.000Z');
    const page = buildCatalogPage(
      [
        cluster({
          id: 'c-fresh',
          firstObservedAt: '2026-09-06T10:00:00.000Z',
          lastSeenAt: '2026-09-06T10:00:00.000Z',
        }),
        ahead,
      ],
      1,
    );
    expect(page.entries[0]?.title).toBe('Director, Privacy Legal');
    const detail = buildVacancyDetail(ahead);
    expect(JSON.stringify(detail)).not.toContain('2026-12-26');
  });
});

/**
 * Срез 2b: страница списка по месту и роли. Именно по таким запросам ищут, и
 * заголовок страницы обязан называть и место, и роль.
 */
describe('страница списка каталога (B209, срез 2b)', () => {
  const summary = {
    place: 'moscow',
    placeLabel: 'Москва',
    role: 'frontend-developer',
    roleLabel: 'Frontend Developer',
    path: '/vacancies/moscow/frontend-developer',
    count: 4,
  };

  it('называет место и роль в заголовке и в каноническом адресе', () => {
    const page = buildListingPage([cluster()], summary, 1);
    expect(page.heading).toBe('Frontend Developer — вакансии, Москва');
    expect(page.canonicalPath).toBe('/vacancies/moscow/frontend-developer');
    expect(page.documentTitle).toContain('Frontend Developer');
    expect(page.documentTitle).toContain('Москва');
  });

  it('называет список по одному месту без роли', () => {
    const page = buildListingPage(
      [cluster()],
      { ...summary, role: undefined, roleLabel: undefined, path: '/vacancies/moscow' },
      1,
    );
    expect(page.heading).toBe('Вакансии — Москва');
    expect(page.description.length).toBeGreaterThanOrEqual(120);
    expect(page.description.length).toBeLessThanOrEqual(160);
  });

  it('нумерует страницы списка адресами самого списка', () => {
    const many = Array.from({ length: CATALOG_PAGE_SIZE + 2 }, (_, index) =>
      cluster({ id: `c${index}`, canonicalTitle: `Frontend Developer ${index}` }),
    );
    const page = buildListingPage(many, summary, 2);
    expect(page.canonicalPath).toBe('/vacancies/moscow/frontend-developer/page/2');
    expect(page.previousPath).toBe('/vacancies/moscow/frontend-developer');
    expect(page.nextPath).toBeUndefined();
  });

  it('ведёт хлебные крошки через каталог к самому списку', () => {
    const page = buildListingPage([cluster()], summary, 1);
    const crumbs = page.jsonLd['@graph'].find((node) => node['@type'] === 'BreadcrumbList');
    expect(JSON.stringify(crumbs)).toContain('/vacancies/moscow/frontend-developer');
  });
});

describe('видимая зарплата каталога', () => {
  it('печатает одно число, когда концы вилки равны, и знак вместо кода валюты', () => {
    const detail = buildVacancyDetail(
      cluster({ salary: { from: 125000, to: 125000, currency: 'RUR' } }),
    )!;
    expect(detail.entry.salaryLabel).toBe(`${(125000).toLocaleString('ru-RU')} ₽ в месяц`);
  });
});

describe('страна в разметке вакансии', () => {
  it('называет страну и требование к кандидату у удалённой вакансии', () => {
    const detail = buildVacancyDetail(
      cluster({ canonicalLocation: 'Berlin, Germany', isRemote: true }),
      undefined,
      undefined,
      NOW,
    )!;
    expect(detail.indexable).toBe(true);
    const posting = JSON.stringify(detail.jsonLd);
    expect(posting).toContain('"addressCountry":"DE"');
    expect(posting).toContain('"applicantLocationRequirements":{"@type":"Country","name":"DE"}');
  });
});

describe('чистые названия и навыки в разметке (B535, круг 5)', () => {
  it('закрывает скобку, обрезанную площадкой, в title, h1 и разметке', () => {
    expect(closeDanglingParentheses('Consultant - Water (Chemical')).toBe(
      'Consultant - Water (Chemical)',
    );
    expect(closeDanglingParentheses('Developer (Backend)')).toBe('Developer (Backend)');
    const detail = buildVacancyDetail(
      cluster({ canonicalTitle: 'Consultant (Chemical' }),
      undefined,
      undefined,
      NOW,
    )!;
    expect(JSON.stringify(detail.jsonLd)).toContain('"title":"Consultant (Chemical)"');
  });

  it('печатает навыки словами, а не слагами', () => {
    expect(readableSkill('Senior-Backend-Engineer')).toBe('Senior Backend Engineer');
    expect(readableSkill('Front-end')).toBe('Front-end');
    const detail = buildVacancyDetail(
      cluster({ skills: ['Digital-Sales-Director', 'GDPR'] }),
      undefined,
      undefined,
      NOW,
    )!;
    expect(JSON.stringify(detail.jsonLd)).toContain('"skills":"Digital Sales Director, GDPR"');
  });
});

describe('B866: период в подписи и baseSalary', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());
  const nb = (n: number) => n.toLocaleString('ru-RU');
  const posting = (detail: ReturnType<typeof buildVacancyDetail>) =>
    detail!.jsonLd['@graph'].find((node) => node['@type'] === 'JobPosting')!;

  it('Himalayas: «15 $ в час» и «… $ в год» на странице и в ленте', () => {
    const hourly = buildVacancyDetail(
      cluster({ salary: { from: 15, to: 15, currency: 'USD', period: 'hour' } }),
    )!;
    expect(hourly.entry.salaryLabel).toBe('15 $ в час');
    const yearly = buildVacancyDetail(
      cluster({ salary: { from: 157500, to: 283500, currency: 'USD' } }),
    )!;
    expect(yearly.entry.salaryLabel).toBe(`${nb(157500)} — ${nb(283500)} $ в год`);
    // период без названия источника в baseSalary не идёт
    expect(posting(yearly)).not.toHaveProperty('baseSalary');
  });

  it('период из текста вакансии подписывается, но baseSalary не получает', () => {
    const detail = buildVacancyDetail(
      cluster({
        salary: { from: 15, to: 25, currency: 'USD', period: 'hour', periodFromText: true },
      }),
    )!;
    expect(detail.entry.salaryLabel).toBe('15 — 25 $ в час');
    expect(posting(detail)).not.toHaveProperty('baseSalary');
  });

  it('период, названный источником, остаётся в baseSalary', () => {
    const detail = buildVacancyDetail(
      cluster({
        salary: {
          from: 15,
          to: 25,
          currency: 'USD',
          period: 'hour',
          periodEvidence: { field: 'himalayas.salaryPeriod', value: 'hourly' },
        },
      }),
    )!;
    expect(posting(detail)).toHaveProperty('baseSalary');
  });
});

describe('B962: подтверждённая площадкой открытой карточка сохраняет разметку', () => {
  const day = 86_400_000;
  const ago = (days: number) => NOW.getTime() - days * day;
  const card = (seenDaysAgo: number) =>
    cluster({
      publishedAt: new Date(ago(60)).toISOString(),
      firstObservedAt: new Date(ago(60)).toISOString(),
      lastSeenAt: new Date(ago(seenDaysAgo)).toISOString(),
    } as Partial<VacancyCluster>);
  const detail = (seenDaysAgo: number, confirmedDaysAgo?: number) =>
    buildVacancyDetail(card(seenDaysAgo), undefined, undefined, NOW, undefined, undefined, () =>
      confirmedDaysAgo === undefined ? undefined : ago(confirmedDaysAgo),
    )!;

  const validThroughOfPage = (page: ReturnType<typeof detail>) =>
    /"validThrough":"([^"]+)"/u.exec(JSON.stringify(page.jsonLd))?.[1];

  it('подтверждена вчера при возрасте карточки 40 суток — JobPosting, validThrough впереди', () => {
    const page = detail(40, 1);
    expect(page.indexable).toBe(true);
    expect(page.entry.lastSeenAt).toBe(new Date(ago(1)).toISOString());
    expect(Date.parse(validThroughOfPage(page)!)).toBeGreaterThan(NOW.getTime());
  });

  it('без подтверждения: 15 суток — без разметки, 13 суток — с ней', () => {
    expect(detail(15).indexable).toBe(false);
    expect(validThroughOfPage(detail(15))).toBeUndefined();
    expect(detail(13).indexable).toBe(true);
    expect(validThroughOfPage(detail(13))).toBeDefined();
  });

  it('подтверждение старше 14 суток не помогает, а более раннее не укорачивает', () => {
    expect(detail(40, 20).indexable).toBe(false);
    expect(validThroughOfPage(detail(40, 20))).toBeUndefined();
    expect(detail(3, 30).entry.lastSeenAt).toBe(new Date(ago(3)).toISOString());
  });

  it('свежую карточку о подтверждении не спрашивает', () => {
    let asked = 0;
    buildVacancyDetail(card(2), undefined, undefined, NOW, undefined, undefined, () => {
      asked += 1;
      return undefined;
    });
    expect(asked).toBe(0);
  });
});
