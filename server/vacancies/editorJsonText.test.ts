import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { editorJsonText } from './editorJsonText';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const block = (text: string, type = 'unstyled') => ({
  key: 'k',
  text,
  type,
  depth: 0,
  inlineStyleRanges: [],
  entityRanges: [],
  data: {},
});

const posting = JSON.stringify({
  blocks: [
    block('О роли', 'header-two'),
    block('Вы ведёте контент "Growth" от идеи до публикации.'),
    block(''),
    block('пишете статьи', 'unordered-list-item'),
    block('ведёте рассылку', 'unordered-list-item'),
    block('Этапы:'),
    block('звонок', 'ordered-list-item'),
    block('задание', 'ordered-list-item'),
  ],
  entityMap: {},
});

describe('B891: описание в виде JSON редактора', () => {
  it('разбирается в абзацы и списки', () => {
    expect(editorJsonText(posting)).toBe(
      [
        'О роли',
        '',
        'Вы ведёте контент "Growth" от идеи до публикации.',
        '',
        '• пишете статьи',
        '• ведёте рассылку',
        '',
        'Этапы:',
        '',
        '1. звонок',
        '2. задание',
      ].join('\n'),
    );
  });

  it('обрезанная выжимка тоже читается', () => {
    expect(editorJsonText(posting.slice(0, posting.indexOf('ведёте рассылку') + 6))).toBe(
      'О роли\n\nВы ведёте контент "Growth" от идеи до публикации.\n\n• пишете статьи',
    );
  });

  it('обычный текст и чужой JSON не трогает', () => {
    expect(editorJsonText('Обычное описание вакансии.')).toBeUndefined();
    expect(editorJsonText('{"name":"Vacancy"}')).toBeUndefined();
    expect(editorJsonText('{"blocks":[]}')).toBeUndefined();
  });
});

describe('B891: площадка отдаёт описание JSON редактора', () => {
  const source = 'src-company-site-acme';
  const raw = JSON.stringify({
    blocks: [
      { key: 'a', text: 'About the role', type: 'unstyled' },
      { key: 'b', text: 'Own the roadmap', type: 'unordered-list-item' },
    ],
  });
  const plain = 'About the role\n\n• Own the roadmap';
  const vacancy = (description: string): UnifiedVacancy => ({
    id: `${source}:1`,
    fingerprint: `${source}:1`,
    title: 'Product Manager',
    company: 'Acme',
    description,
    requiredSkills: [],
    url: 'https://acme.jobspage.co/jobs/1',
    provenance: {
      sourceType: 'json_api',
      sourceId: source,
      externalId: '1',
      sourceUrl: 'https://acme.jobspage.co/jobs/1',
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date().toISOString(),
    status: 'active',
  });

  function world() {
    const pool = new SqliteVacancyPoolStore({
      databasePath: ':memory:',
      diskCritical: () => false,
    });
    const engine = new MultiSourceVacancyEngine({
      sources: [
        {
          id: source,
          name: 'Acme',
          type: 'json_api',
          enabled: true,
          targetUrl: 'https://acme.jobspage.co/jobs',
          refreshIntervalMinutes: 60,
          itemsFoundTotal: 0,
          itemsActiveTotal: 0,
        },
      ],
      pool,
      fetcher: async () => [vacancy(raw)],
      recluster: { mode: 'keyed', batchSize: 10 },
    });
    return { pool, engine };
  }

  it('в пул и в карточку идёт обычный текст', async () => {
    const { pool, engine } = world();

    await engine.syncSource(source);

    expect(pool.getVacancy(`${source}:1`)?.description).toBe(plain);
    expect(pool.loadClusters()[0]?.descriptionSummary).toBe(plain);
    pool.close();
  });

  it('уже записанная выжимка в JSON заменяется при следующем чтении', async () => {
    const { pool, engine } = world();
    await engine.syncSource(source);
    const cluster = pool.loadClusters()[0]!;
    pool.saveClusters([{ ...cluster, descriptionSummary: raw.slice(0, 300) }]);

    await engine.syncSource(source);

    expect(pool.loadClusters()[0]?.descriptionSummary).toBe(plain);
    pool.close();
  });
});
