import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { parseVacancy } from './parseVacancy';

/** Запись пула так, как её пишет каждое семейство источников. */
const stored = (sourceType: string, sourceId: string, extra: object = {}) => ({
  id: `${sourceId}:1`,
  title: 'Инженер',
  publishedAt: '2026-12-01T10:00:00.000Z',
  provenance: {
    sourceType,
    sourceId,
    sourceUrl: 'https://example.test/1',
    externalId: '1',
    observedAt: '2026-12-02T10:00:00.000Z',
  },
  ...extra,
});

const SAMPLES = [
  stored('json_api', 'hh-search', { fullDescription: 'Текст', requiredSkills: ['SQL'] }),
  stored('json_api', 'ats-greenhouse-acme', { location: 'Berlin' }),
  stored('json_api', 'src-workday-acme', { salary: { min: 1, currency: 'EUR' } }),
  stored('json_api', 'src-amazon-jobs'),
  stored('json_api', 'src-company-site-acme'),
  stored('telegram', 'src-telegram-jobs'),
  stored('rss', 'src-rss-weworkremotely'),
  stored('linkedin', 'src-linkedin-guest'),
];

describe('parseVacancy', () => {
  it.each(SAMPLES)('читает запись источника $provenance.sourceId без изменений', (sample) => {
    expect(parseVacancy(JSON.stringify(sample))).toEqual(sample);
  });

  it.each(['id', 'title', 'publishedAt', 'provenance'])('без поля %s записи нет', (field) => {
    const broken = { ...stored('json_api', 'hh-search'), [field]: undefined };
    expect(parseVacancy(JSON.stringify(broken))).toBeUndefined();
  });

  it.each(['', 'null', '42', '{'])('испорченная строка %j — записи нет', (payload) => {
    expect(parseVacancy(payload)).toBeUndefined();
  });

  it('чтение известных карточек не тянет хранилище пула', async () => {
    const result = await build({
      entryPoints: ['server/vacancies/knownVacancyReader.ts'],
      bundle: true,
      platform: 'node',
      format: 'esm',
      write: false,
      metafile: true,
      packages: 'external',
      logLevel: 'silent',
    });
    const inputs = Object.keys(result.metafile.inputs);
    expect(inputs.filter((path) => path.endsWith('sqliteVacancyPoolStore.ts'))).toEqual([]);
  }, 60_000);
});
