import { it, expect } from 'vitest';
import { relatedSalaryMarkets } from '../salaryMarket/relatedSalaryMarkets';
import salaryIndex from '../../scripts/fixtures/salary-index.json';
import type {
  SalaryMarketIndexEntry,
  SalaryMarketSnapshot,
} from '../../shared/salaryMarketSnapshot';
it('joins explicit ontology adjacency to actual published paths without guessing siblings', () => {
  const source = {
    role: 'frontend',
    profession: { kind: 'b267', roleId: 'eng.frontend.ic' },
  } as SalaryMarketSnapshot;
  const entry = (role: string, roleId: string, indexable = true): SalaryMarketIndexEntry => ({
    role,
    roleLabel: role,
    sampleSize: 20,
    indexable,
    updatedAt: '2026-10-24T00:00:00Z',
    profession: { kind: 'b267', roleId },
  });
  expect(
    relatedSalaryMarkets(source, [
      entry('actual-backend-path', 'eng.backend.ic'),
      entry('unpublished-lead', 'eng.frontend.lead', false),
      entry('unrelated', 'eng.fullstack.ic'),
      entry('frontend', 'eng.frontend.ic'),
    ]).map((row) => row.role),
  ).toEqual(['actual-backend-path']);
  expect(
    relatedSalaryMarkets({ ...source, profession: { kind: 'unclassified_title' } }, [
      entry('actual-backend-path', 'eng.backend.ic'),
    ]),
  ).toEqual([]);
});

it('gives every role outside the first portion of the directory a place in some block (B904)', () => {
  const index = (salaryIndex as [string, string, string, number, boolean][]).map(
    ([role, roleLabel, roleId, sampleSize, indexable]): SalaryMarketIndexEntry => ({
      role,
      roleLabel,
      sampleSize,
      indexable,
      updatedAt: '2026-12-19T00:00:00Z',
      profession: { kind: 'b267', roleId },
      // These pages show city salaries instead of the block.
      ...(['accountant', 'chief-accountant', 'social-media-manager'].includes(role)
        ? { cityPage: true }
        : {}),
    }),
  );
  const shown = index
    .filter((entry) => !entry.cityPage)
    .map((entry) => relatedSalaryMarkets(entry, index).map((row) => row.role));
  expect(Math.max(...shown.map((roles) => roles.length))).toBeLessThanOrEqual(3);
  const linked = new Set([...index.slice(0, 20).map((entry) => entry.role), ...shown.flat()]);
  expect(index.filter((entry) => entry.indexable && !linked.has(entry.role))).toEqual([]);
});
