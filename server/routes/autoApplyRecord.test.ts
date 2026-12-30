import { describe, expect, it } from 'vitest';
import type { VacancyFitView } from '../../shared/vacancyFit';
import type { CandidateAutomationQueueItem } from '../candidate/sqliteCandidateAutomationRepository';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { withRuntimePlaces } from '../vacancies/clusterPlaces';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { resolveRecordCluster } from '../vacancies/poolVacancyCluster';
import { clusterVacancies, createClusterFromVacancy } from '../vacancies/vacancyDeduplicator';
import { autoApplyVacancyOf, createAutoApplyFillPorts } from './autoApplyFillJob';
import { siteFormOf } from './autoApplyPorts';
import { createPlaceCheck, queuedRecordProblem, suitableRecords } from './autoApplyRecord';
import type { RouteDeps } from './deps';
import { resolvePitchVacancy } from './letterVacancy';

/** Длиннее 40 разных слов: короче тексты двух записей не сверяются. */
const TEXT =
  'Строим хранилище данных для аналитики, пишем на SQL и Python, отвечаем за витрины и качество данных. ' +
  'Нужен опыт с Airflow, dbt и ClickHouse, умение разбирать чужой код, договариваться с заказчиками отчётов, ' +
  'описывать модели, следить за задержками загрузок, проводить ревью, помогать младшим коллегам, дежурить раз в месяц, ' +
  'готовить планы работ и рассказывать команде результаты каждую неделю.';
const OTHER_TEXT =
  'Сопровождаем кассовые серверы магазинов: принимаем заявки, меняем оборудование, выезжаем на точки, ведём склад запчастей. ' +
  'Требуются водительские права, знание Windows Server, готовность к ночным сменам, аккуратность, грамотная речь, ' +
  'навыки пайки, чтение схем, работа с подрядчиками, оформление актов, инвентаризация техники, обучение продавцов, ' +
  'поддержка телефонии, замена дисков, настройка принтеров этикеток и сканеров.';
const TITLE = 'Инженер данных';
const ALL = ['hh', 'linkedin', 'site'] as const;

function record(id: string, url: string, change: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  const [sourceId, externalId] = id.split(':') as [string, string];
  return {
    id, title: TITLE, company: 'Ромашка', isRemote: false, requiredSkills: ['SQL'],
    description: TEXT, fullDescription: TEXT, url,
    provenance: { sourceId, sourceName: sourceId, sourceType: 'json_api', sourceUrl: url, externalId, observedAt: '2026-12-20T00:00:00.000Z' },
    publishedAt: '2026-12-20T00:00:00.000Z', status: 'active', ...change,
  } as unknown as UnifiedVacancy;
}
const hh = (id: string, change: Partial<UnifiedVacancy>) => record(`src-hh-search:${id}`, `https://hh.ru/vacancy/${id}`, change);
const lever = (id: string, change: Partial<UnifiedVacancy>) => record(`src-lever-a:${id}`, `https://jobs.lever.co/acme/${id}`, change);
const linkedin = (id: string, change: Partial<UnifiedVacancy>) => record(`src-company-li-a:${id}`, `https://www.linkedin.com/jobs/view/${id}`, change);

/** Карточка из этих записей: своя запись — первая. */
function cardOf(records: readonly UnifiedVacancy[], change: Partial<VacancyCluster> = {}): VacancyCluster {
  const cluster = { ...createClusterFromVacancy(records[0]!), sources: records.map(({ provenance }) => provenance), ...change };
  return withRuntimePlaces([cluster], records)[0]!;
}

function depsOf(records: readonly UnifiedVacancy[], searchLocations: readonly string[], card = cardOf(records), closed: readonly string[] = [], rights: object = {}): RouteDeps {
  const profile = { searchLocations, workFormats: [], ...rights };
  return {
    candidateStore: {
      getSnapshot: () => ({ memory: [], resume: null, documents: [] }),
      getCandidateWorkspace: () => null,
      decisionProfileRepo: { get: () => profile },
    },
    multiSourceEngine: {
      getVacancy: (id: string) => records.find((one) => one.id === id),
      getActiveCluster: (id: string) => ([card.id, ...records.map((one) => `cluster-${one.id}`)].includes(id) ? card : undefined),
      ...(closed.length ? { closedSelection: () => new Set(closed) } : {}),
    },
  } as unknown as RouteDeps;
}

const view = (blocks: readonly string[] = []) =>
  ({
    state: 'ready', requirements: [],
    result: {
      status: 'assessed', dataState: 'known', coveragePercent: 80, coverage: { total: 4 },
      conditionBlocks: blocks.map((requirementId) => ({ requirementId })),
    },
  }) as unknown as VacancyFitView;

function choose(records: readonly UnifiedVacancy[], wished: readonly string[], options: { card?: VacancyCluster; blocks?: readonly string[]; closed?: readonly string[] } = {}) {
  const card = options.card ?? cardOf(records);
  const deps = depsOf(records, wished, card);
  const item = { cluster: card, explanation: { roleMatch: 'target', fitView: view(options.blocks) } } as unknown as MatchedVacancyItem;
  return autoApplyVacancyOf(item, [TITLE], ALL, () =>
    suitableRecords(deps, card, { roles: [TITLE], suits: createPlaceCheck(deps, 'alice'), closed: new Set(options.closed), wished }));
}

const MOSCOW = { location: 'Москва' };
const KAZAN = { location: 'Казань' };

describe('B922: запись, на которую уходит автоотклик', () => {
  it.each([
    ['hh.ru: главный город Москва', [hh('101', MOSCOW), hh('102', KAZAN)], 'https://hh.ru/vacancy/102'],
    ['hh.ru: главный город Казань', [hh('102', KAZAN), hh('101', MOSCOW)], 'https://hh.ru/vacancy/102'],
    ['форма в Казани, hh.ru в Москве', [lever('9', KAZAN), hh('101', MOSCOW)], 'https://jobs.lever.co/acme/9'],
    ['две формы работодателя', [lever('8', MOSCOW), lever('9', KAZAN)], 'https://jobs.lever.co/acme/9'],
    ['LinkedIn в двух городах', [linkedin('501', MOSCOW), linkedin('502', KAZAN)], 'https://www.linkedin.com/jobs/view/502'],
  ])('Москва и Казань, подходит Казань — %s', (_name, records, url) => {
    const chosen = choose(records, ['Казань'], { blocks: ['geo:onsite'] });
    expect(chosen?.targetUrl).toBe(url);
    expect(chosen?.clusterId).toBe(`cluster-${records.find((one) => one.url === url)!.id}`);
    expect(chosen?.cardIds).toEqual(expect.arrayContaining(records.map(({ id }) => `cluster-${id}`)));
  });

  it('подходят оба города: первым идёт названный кандидатом раньше', () => {
    const records = [hh('101', MOSCOW), hh('102', KAZAN)];
    expect(choose(records, ['Казань', 'Москва'])?.targetUrl).toBe('https://hh.ru/vacancy/102');
    expect(choose(records, ['Москва', 'Казань'])?.targetUrl).toBe('https://hh.ru/vacancy/101');
  });

  it('удалёнка и офис в одной карточке: отклик идёт в удалённую', () => {
    const records = [hh('101', MOSCOW), lever('9', { location: 'Россия', isRemote: true })];
    expect(choose(records, ['Удалённо из РФ'], { blocks: ['geo:onsite'] })).toMatchObject({ platform: 'site', targetUrl: 'https://jobs.lever.co/acme/9' });
  });

  it.each([
    ['ни один город не подходит', [hh('101', MOSCOW), hh('102', KAZAN)], ['Самара']],
    ['место подходящей записи неизвестно', [hh('101', MOSCOW), hh('102', { location: undefined })], ['Казань']],
    ['кандидат мест не назвал', [hh('101', MOSCOW), hh('102', KAZAN)], []],
  ])('не ставится: %s', (_name, records, wished) => {
    expect(choose(records, wished)).toBeNull();
  });

  it('снятая с площадки запись подходящего города не берётся', () => {
    const records = [hh('101', MOSCOW), hh('102', KAZAN)];
    expect(choose(records, ['Казань'], { closed: ['src-hh-search:102'] })).toBeNull();
    expect(choose([records[0]!, hh('102', { ...KAZAN, status: 'archived' })], ['Казань'])).toBeNull();
  });

  it('две должности в карточке, первая по порядку не та: берётся запись нужной роли', () => {
    const own = lever('9', KAZAN);
    const card = { ...cardOf([own]), sources: [hh('101', KAZAN).provenance, hh('102', KAZAN).provenance, own.provenance] };
    const records = [hh('101', { ...KAZAN, title: 'Руководитель отдела данных' }), hh('102', KAZAN), own];
    expect(choose(records, ['Казань'], { card })).toMatchObject({ title: TITLE, targetUrl: 'https://hh.ru/vacancy/102', clusterId: 'cluster-src-hh-search:102' });
  });

  it('две вакансии с одним названием: отклик идёт только в ту, чей текст оценён', () => {
    const other = { description: OTHER_TEXT, fullDescription: OTHER_TEXT };
    const own = lever('9', KAZAN);
    expect(choose([own, hh('102', { ...KAZAN, ...other })], ['Казань'])).toMatchObject({ targetUrl: own.url, clusterId: 'cluster-src-lever-a:9' });
    expect(choose([lever('9', MOSCOW), hh('102', { ...KAZAN, ...other })], ['Казань'])).toBeNull();
  });

  it('своя запись снята: судят по заменившей её, без замены отклика нет', () => {
    const records = [lever('9', { ...KAZAN, status: 'archived' }), hh('102', KAZAN)];
    expect(choose(records, ['Казань'])).toBeNull();
    const card = cardOf(records, { textRecordId: 'src-hh-search:102' });
    expect(choose(records, ['Казань'], { card })?.targetUrl).toBe('https://hh.ru/vacancy/102');
  });

  it('своя запись карточки — другая должность: процент посчитан по ней, отклик не ставится', () => {
    const records = [lever('8', { ...KAZAN, title: 'Руководитель отдела данных' }), hh('102', KAZAN)];
    expect(choose(records, ['Казань'], { card: cardOf(records, { canonicalTitle: TITLE }) })).toBeNull();
  });

  it('условие не про место отклик по-прежнему держит', () => {
    expect(choose([hh('101', MOSCOW), hh('102', KAZAN)], ['Казань'], { blocks: ['language'] })).toBeNull();
  });

  it('одна запись судится по прежним правилам', () => {
    const only = hh('102', KAZAN);
    expect(choose([only], [])).toMatchObject({ clusterId: 'cluster-src-hh-search:102', targetUrl: only.url });
    expect(choose([only], [], { blocks: ['geo:onsite'] })).toBeNull();
  });

  it('сведённая подборкой карточка двух городов ведёт в нужный', () => {
    const records = [hh('101', MOSCOW), hh('102', KAZAN)];
    const [card, ...rest] = withRuntimePlaces(clusterVacancies(records), records);
    expect(rest).toEqual([]);
    expect(choose(records, ['Казань'], { card: card! })?.targetUrl).toBe('https://hh.ru/vacancy/102');
  });
});

describe('B922: один автоотклик на карточку', () => {
  const records = [hh('101', MOSCOW), hh('102', KAZAN)];
  const applied = (clusterId: string | null, vacancy: object = {}) => ({ id: 'a1', stage: 'applied', appliedAt: '2026-05-01T00:00:00.000Z', clusterId, vacancy });
  const isTaken = (applications: readonly unknown[], attempted: readonly string[] = []) =>
    createAutoApplyFillPorts(
      { log: {} } as never,
      { candidateStore: { listApplications: () => applications, findSentApplication: () => null } } as never,
      {
        repository: {}, forms: {},
        hh: { attemptsFor: (_id: string, vacancyId: string) => (attempted.includes(vacancyId) ? [{ outcome: 'sent', failureCode: null }] : []) },
      } as never,
      async () => null,
    ).isTaken('alice', choose(records, ['Казань'])!);

  it('откликов не было — вакансия свободна', () => {
    expect(isTaken([])).toBe(false);
    expect(isTaken([applied('cluster-src-hh-search:900', { title: TITLE, company: 'Другая' })])).toBe(false);
  });

  it.each([
    ['ручной отклик в другой город', applied('cluster-src-hh-search:101')],
    ['старый отклик на общую карточку, сохранённый без приставки', applied('src-hh-search:101')],
    ['черновик в другой город', { id: 'a1', stage: 'saved', clusterId: 'cluster-src-hh-search:101', vacancy: null }],
    ['старый отклик, у которого остался только адрес другого города', applied(null, { url: 'https://kazan.hh.ru/vacancy/101' })],
    ['старый отклик той же компании на ту же должность', applied('cluster-gone', { title: TITLE, company: 'Ромашка' })],
  ])('%s занимает всю карточку', (_name, application) => {
    expect(isTaken([application])).toBe(true);
  });

  it('отправка через hh.ru в другой город тоже считается', () => {
    expect(isTaken([], ['101'])).toBe(true);
  });
});

describe('B922: сверка записи перед отправкой', () => {
  const queued = (clusterId: string, targetUrl: string, title = TITLE) =>
    ({ candidateId: 'alice', payload: { clusterId, targetUrl, title, platform: 'hh' } }) as unknown as CandidateAutomationQueueItem;
  const problem = (records: readonly UnifiedVacancy[], wished: readonly string[], item: CandidateAutomationQueueItem) =>
    queuedRecordProblem(depsOf(records, wished), item, [TITLE]);
  const own = queued('cluster-src-hh-search:102', 'https://hh.ru/vacancy/102');

  it('город подходит — отклик уходит', () => {
    expect(problem([hh('101', MOSCOW), hh('102', KAZAN)], ['Казань'], own)).toBeNull();
    expect(problem([hh('102', KAZAN)], ['Казань'], own)).toBeNull();
    expect(problem([hh('102', KAZAN)], [], own)).toBeNull();
  });

  it('B922: права на работу в стране вакансии нет — отклик снимается перед отправкой', () => {
    const dubai = hh('102', { location: 'Дубай, ОАЭ' });
    const at = (rights: object) => queuedRecordProblem(depsOf([dubai], [], undefined, [], rights), own, [TITLE]);
    expect(at({})).toBe('work_right');
    expect(at({ citizenship: ['РФ'] })).toBe('work_right');
    expect(at({ workRights: [{ country: 'AE', status: 'authorized' }] })).toBeNull();
  });

  it('B922: страну сняли в условиях поиска — отсев видит это сразу', () => {
    const workRights = [{ country: 'AE', status: 'authorized' }];
    const deps = depsOf([hh('102', { location: 'Дубай, ОАЭ' })], [], undefined, [], { workRights });
    expect(queuedRecordProblem(deps, own, [TITLE])).toBeNull();
    workRights.length = 0;
    expect(queuedRecordProblem(deps, own, [TITLE])).toBe('work_right');
  });

  it('B922: ссылка отклика не совпала с записью — страна сверяется по записи карточки', () => {
    const at = (location: string) =>
      queuedRecordProblem(depsOf([hh('102', { location })], []), queued('cluster-src-hh-search:102', 'https://example.com/job'), [TITLE]);
    expect(at('Дубай, ОАЭ')).toBe('work_right');
    expect(at('Казань')).toBeNull();
  });

  it('письмо написано по одной вакансии, а ссылка ведёт на другую с тем же названием: отклик снимается', () => {
    const other = { ...KAZAN, description: OTHER_TEXT, fullDescription: OTHER_TEXT };
    const item = queued('cluster-src-lever-a:9', 'https://hh.ru/vacancy/102');
    expect(problem([lever('9', KAZAN), hh('102', other)], ['Казань'], item)).toBe('role_mismatch');
    expect(problem([lever('9', KAZAN), hh('102', KAZAN)], ['Казань'], item)).toBeNull();
  });

  it('город записи сменился между постановкой и отправкой', () => {
    expect(problem([hh('101', MOSCOW), hh('102', { location: 'Самара' })], ['Казань'], own)).toBe('place_mismatch');
    expect(problem([hh('102', { location: 'Самара' })], ['Казань'], own)).toBe('place_mismatch');
  });

  it('отклик, вставший раньше на общую карточку, снимается, если ссылка ведёт в другой город', () => {
    const records = [lever('9', KAZAN), hh('101', MOSCOW)];
    expect(problem(records, ['Казань'], queued('cluster-src-lever-a:9', 'https://hh.ru/vacancy/101'))).toBe('place_mismatch');
  });

  it('место неизвестно или кандидат его не назвал, а городов несколько', () => {
    const records = [hh('101', MOSCOW), hh('102', KAZAN)];
    expect(problem(records, [], own)).toBe('place_unknown');
    expect(problem(records, ['Казань'], queued('cluster-src-hh-search:102', 'https://example.test/1'))).toBe('place_unknown');
  });

  it('карточка не нашлась или снята недавно: отклик ждёт, а не снимается', () => {
    const now = new Date('2026-12-25T12:00:00.000Z');
    const at = (goneAt?: string) => {
      const deps = depsOf([hh('900', MOSCOW)], ['Казань']);
      const engine = { ...deps.multiSourceEngine, goneSince: () => goneAt } as unknown as RouteDeps['multiSourceEngine'];
      return queuedRecordProblem({ ...deps, multiSourceEngine: engine }, own, [TITLE], now);
    };
    expect(at()).toBe('wait');
    expect(at('2026-12-25T03:00:00.000Z')).toBe('wait');
    expect(at('2026-12-20T03:00:00.000Z')).toBe('vacancy_closed');
  });

  it('своя запись снята, другая живая: отклик не уходит и не висит вечно', () => {
    const now = new Date('2026-12-25T12:00:00.000Z');
    const item = queued('cluster-src-lever-a:9', 'https://hh.ru/vacancy/102');
    const live = hh('102', KAZAN);
    expect(problem([lever('9', { ...KAZAN, status: 'archived' }), live], ['Казань'], item)).toBe('vacancy_closed');
    const at = (goneAt?: string) => {
      const deps = depsOf([live], ['Казань'], cardOf([lever('9', KAZAN), live]));
      const goneSince = (id: string) => (id === 'cluster-src-lever-a:9' ? goneAt : undefined);
      const engine = { ...deps.multiSourceEngine, goneSince } as unknown as RouteDeps['multiSourceEngine'];
      return queuedRecordProblem({ ...deps, multiSourceEngine: engine }, item, [TITLE], now);
    };
    expect(at('2026-12-25T03:00:00.000Z')).toBe('wait');
    expect(at('2026-12-20T03:00:00.000Z')).toBe('vacancy_closed');
    // Без следа о снятии ждёт не дольше семи суток: autoApplyRepeat.test.ts, «не нашлась за семь суток».
    expect(at()).toBe('wait');
  });

  it('запись закрыта или по адресу теперь другая должность', () => {
    expect(problem([hh('101', KAZAN), hh('102', { ...KAZAN, status: 'archived' })], ['Казань'], own)).toBe('vacancy_closed');
    expect(problem([hh('101', KAZAN), hh('102', { ...KAZAN, title: 'Руководитель отдела данных' })], ['Казань'], own)).toBe('role_mismatch');
  });
});

describe('B922: форма и письмо — той же записи', () => {
  const records = [lever('8', MOSCOW), lever('9', KAZAN)];

  it('форма работодателя открывается в городе отклика', () => {
    const deps = depsOf(records, ['Казань'], cardOf(records, { primaryUrl: records[0]!.url }));
    expect(siteFormOf(deps, 'cluster-src-lever-a:9')?.url).toContain('/acme/9');
    expect(siteFormOf(deps, 'cluster-src-lever-a:8')?.url).toContain('/acme/8');
  });

  it('навыки письма и резюме — только своей записи, без навыков остальных', () => {
    const own = lever('9', { ...KAZAN, requiredSkills: ['Python'] });
    const card = { ...cardOf([own, hh('102', KAZAN)]), skills: ['Python', 'SQL'] };
    expect(resolvePitchVacancy({} as never, card.id, card, own).requiredSkills).toEqual(['Python']);
    const cluster = resolveRecordCluster(depsOf([own, hh('102', KAZAN)], [], card).multiSourceEngine, card.id);
    expect(cluster).toMatchObject({ id: card.id, skills: ['Python'], primaryUrl: own.url });
    expect(cluster?.sources).toHaveLength(1);
  });

  it('письмо называет место своей записи, а не склейки', () => {
    const remote = lever('9', { location: 'Россия', isRemote: true });
    const card = { ...cardOf([remote]), canonicalLocation: 'Москва', isRemote: false };
    expect(resolvePitchVacancy({} as never, card.id, card, remote)).toMatchObject({ location: 'Россия', isRemote: true });
    expect(resolvePitchVacancy({} as never, card.id, cardOf([remote]), remote)).toMatchObject({ location: 'Россия', isRemote: true });
  });
});
