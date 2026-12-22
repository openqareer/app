import { describe, expect, it } from 'vitest';
import { mergeShown, renderFile } from './yandex-shown-lists.mjs';

const row = (value, ...points) => ({
  text_indicator: { value },
  statistics: points.map(([date, count]) => ({ date, field: 'IMPRESSIONS', value: count })),
});

describe('yandex-shown-lists', () => {
  it('keeps the latest day a list was shown and forgets after 28 days', () => {
    const merged = mergeShown(
      { '/vacancies/old': '2026-11-01', '/vacancies/kept': '2026-12-01' },
      [
        row('/vacancies/exton', ['2026-12-10', 3], ['2026-12-12', 2], ['2026-12-20', 0]),
        row('/vacancies/job/some-card', ['2026-12-10', 3]),
        row('/blog/x', ['2026-12-10', 3]),
      ],
      '2026-12-22',
    );
    expect(merged).toEqual({ '/vacancies/exton': '2026-12-12', '/vacancies/kept': '2026-12-01' });
  });

  it('takes only plain slugs and dates, so nothing can escape into the generated file', () => {
    const merged = mergeShown(
      {},
      [
        row("/vacancies/x', evil: process.exit(1), '", ['2026-12-20', 1]),
        row('/vacancies/exton', ["2026-12-20' + evil + '", 1]),
      ],
      '2026-12-22',
    );
    expect(merged).toEqual({});
  });

  it('writes a file the next run can read back', () => {
    expect(renderFile('2026-12-22', { '/vacancies/exton': '2026-12-12' })).toContain(
      "'/vacancies/exton': '2026-12-12',",
    );
  });
});
