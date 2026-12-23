import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { planClusterSplit } from './clusterSplit';
import { outsideOwner } from './clusterSplitPages';
import { clusterBatchByKeys } from './keyedClusterer';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import {
  clusterVacancies,
  createClusterFromVacancy,
  extractAtsLink,
  mergeVacancyIntoCluster,
  normalizeUrl,
} from './vacancyDeduplicator';

/** B873: номер вакансии в запросе ссылки — часть ссылки, метки перехода — нет. */

const ADP = 'https://workforcenow.adp.com/mascsr/default/mdf/recruitment/recruitment.html';
const adpFirst = `${ADP}?cid=604fc0d6-f937-4069-99f6-c8afd41ed5f5&ccId=19000101_000001&jobId=582972&source=IN&lang=en_US`;
const adpSecond = `${ADP}?cid=d10fa923-90b0-455b-aa60-c6205626cb00&ccId=19000101_000003&jobId=9201618973169_1&lang=en_US`;
const PAYCOR = 'https://recruitingbypaycor.com/career/JobIntroduction.action';
const paycorFirst = `${PAYCOR}?clientId=8a7883c68eee9454018f2b7978f2752a&id=8a78859fa064222601a06d25571a3ce7`;
const paycorSecond = `${PAYCOR}?clientId=8a7883c68eee9454018f2b7978f2752a&id=8a78859fa064222601a06d25571a9999`;

function vacancy(
  sourceId: string,
  externalId: string,
  url: string,
  company: string,
  title: string,
): UnifiedVacancy {
  return {
    id: `${sourceId}:${externalId}`,
    fingerprint: `fp-${sourceId}-${externalId}`,
    title,
    company,
    description: '',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      externalId,
      observedAt: '2026-12-16T00:00:00.000Z',
    },
    publishedAt: '2026-12-16T00:00:00.000Z',
    status: 'active',
  };
}

const indeed = (id: string, url: string, company: string, title: string) =>
  vacancy('src-indeed', id, url, company, title);

describe('B873: ключ ссылки', () => {
  it.each([
    ['ADP: разные cid и jobId', adpFirst, adpSecond],
    ['Paycor: разные id', paycorFirst, paycorSecond],
    [
      'маршрут после решётки',
      'https://usource.ripplehire.com/candidate/?token=a&lang=en#detail/job/66709',
      'https://usource.ripplehire.com/candidate/?token=a&lang=en#detail/job/66710',
    ],
    [
      'доска Greenhouse во фрейме',
      'https://boards.greenhouse.io/embed/job_app?token=111',
      'https://boards.greenhouse.io/embed/job_app?token=222',
    ],
    [
      'ref с номером',
      'https://example.com/careers?ref=R-1001',
      'https://example.com/careers?ref=R-1002',
    ],
  ])('%s — разные ссылки', (_name, a, b) => {
    expect(normalizeUrl(a)).not.toBe(normalizeUrl(b));
  });

  it.each([
    [
      'метки перехода и порядок параметров',
      `${ADP}?jobId=1&cid=a`,
      `${ADP}?cid=a&utm_source=indeed&source=IN&lang=en_US&jobId=1`,
    ],
    ['экранированный амперсанд', `${ADP}?cid=a&jobId=1`, `${ADP}?cid=a&amp;jobId=1`],
    [
      'якорь страницы',
      'https://acme.com/careers?gh_jid=5#jobs',
      'https://acme.com/careers/?gh_jid=5&ref=indeed.com',
    ],
    [
      'пустой хвост applytojob',
      'https://a.applytojob.com/apply/Xy/Lead?source=INDE&~',
      'https://a.applytojob.com/apply/Xy/Lead',
    ],
  ])('%s — одна ссылка', (_name, a, b) => {
    expect(normalizeUrl(a)).toBe(normalizeUrl(b));
  });

  it('ссылка без запроса даёт прежний ключ: записанные ключи остаются рабочими', () => {
    expect(normalizeUrl('https://Boards.Greenhouse.io/acme/jobs/12/?utm_source=x')).toBe(
      'https://boards.greenhouse.io/acme/jobs/12',
    );
  });

  it('ATS-ссылка из описания сохраняет номер вакансии', () => {
    expect(extractAtsLink('Apply: https://boards.greenhouse.io/embed/job_app?token=111')).not.toBe(
      extractAtsLink('Apply: https://boards.greenhouse.io/embed/job_app?token=222'),
    );
  });
});

describe('B873: склейка по ссылке', () => {
  it('вакансии разных работодателей на ADP и Paycor остаются разными', () => {
    const clusters = clusterVacancies([
      indeed('1', adpFirst, '120Water', 'Sampling Support Associate'),
      indeed('2', adpSecond, 'Contoso Dental', 'Hygienist'),
      indeed('3', paycorFirst, 'Cisco-Eagle', 'Account Executive'),
      indeed('4', paycorSecond, 'Fabrikam', 'Forklift Driver'),
    ]);
    expect(clusters).toHaveLength(4);
  });

  it('одна вакансия с метками разных площадок склеивается по ссылке', () => {
    const clusters = clusterVacancies([
      indeed('1', adpFirst, '120Water', 'Sampling Support Associate'),
      vacancy(
        'src-himalayas',
        '9',
        adpFirst.replace('source=IN', 'utm_source=himalayas'),
        '120 Water Inc',
        'Water Sampling Associate',
      ),
    ]);
    expect(clusters).toHaveLength(1);
  });

  it('два номера одной доски по одной ссылке не склеиваются', () => {
    const shared = 'https://acme.example/careers';
    const clusters = clusterVacancies([
      vacancy('ats-acme', '1', shared, 'Acme', 'Accountant'),
      vacancy('ats-acme', '2', shared, 'Acme Logistics Group', 'Welder'),
    ]);
    expect(clusters).toHaveLength(2);
  });

  it('тот же номер той же доски по той же ссылке — одна вакансия', () => {
    const shared = 'https://acme.example/careers';
    const clusters = clusterVacancies([
      vacancy('ats-acme', '1', shared, 'Acme', 'Accountant'),
      { ...vacancy('ats-acme', '1', shared, 'Acme', 'Senior Accountant'), fingerprint: 'fp-new' },
    ]);
    expect(clusters).toHaveLength(1);
  });

  it('повторный опрос с новым параметром визита не даёт новой карточки', () => {
    const store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const poll = (visit: string) =>
      indeed('1', `${ADP}?cid=a&jobId=1&sid=${visit}`, '120Water', 'Sampling Support Associate');

    clusterBatchByKeys(store, [poll('first')]);
    const again = clusterBatchByKeys(store, [poll('second')]);

    expect(again.created).toBe(0);
    expect(store.countClusters()).toBe(1);
  });

  it('разбиение расклеивает кластер, склеенный по ссылке без запроса', () => {
    const first = indeed('1', adpFirst, '120Water', 'Sampling Support Associate');
    const second = indeed('2', adpSecond, 'Contoso Dental', 'Hygienist');
    const glued = createClusterFromVacancy(first);
    mergeVacancyIntoCluster(glued, second);
    const pieces = planClusterSplit(
      glued,
      new Map([
        [first.id, first],
        [second.id, second],
      ]),
    );
    expect(pieces.map((piece) => piece.canonicalCompany)).toEqual(['120Water', 'Contoso Dental']);
  });

  it('разбиение находит владельца страницы по ключу, записанному до B873', () => {
    const directory = mkdtempSync(join(tmpdir(), 'link-keys-'));
    const databasePath = join(directory, 'pool.db');
    const store = new SqliteVacancyPoolStore({ databasePath });
    const record = indeed('1', adpFirst, '120Water', 'Sampling Support Associate');
    clusterBatchByKeys(store, [record]);
    const db = new DatabaseSync(databasePath);
    db.prepare("UPDATE vacancy_cluster_keys SET key = ? WHERE kind = 'url'").run(ADP);

    const owner = outsideOwner(
      db,
      {
        entry_key: 'old',
        path: '/vacancies/job/old',
        title: record.title,
        company: record.company,
        source_url: adpFirst,
      },
      new Set(),
    );

    expect(owner?.canonicalCompany).toBe('120Water');
    db.close();
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
});
