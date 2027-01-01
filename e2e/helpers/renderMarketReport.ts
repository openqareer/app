import { readFileSync } from 'node:fs';
import type { MarketDashboardExtras, MarketReport } from '../../shared/marketReport';
import { renderMarketReportsHub } from '../../server/routes/marketReportRoutes';

/** Prints /reports as the server renders it: the built template with production-size numbers. */
const REPORT: MarketReport = {
  year: '2026',
  generatedAt: '2027-01-01',
  vacancies: 2_800_642,
  sourceRecords: 6_553_488,
  remote: 212_000,
  withPeriodisedRange: 206_189,
  salaryGroups: [
    { currency: 'RUR', period: 'month', sample: 128_447, medianLow: 80_000, medianHigh: 100_000 },
    {
      currency: 'UZS',
      period: 'month',
      sample: 4_445,
      medianLow: 6_000_000,
      medianHigh: 10_000_000,
    },
  ],
  hiddenSalaryGroups: 52,
  topRoles: [
    { slug: 'dev', label: 'Разработчик программного обеспечения', count: 128_969 },
    { slug: 'sales', label: 'Менеджер по продажам', count: 99_120 },
  ],
};

const EXTRAS: MarketDashboardExtras = {
  updatedAt: '2027-01-01',
  activePoolVacancies: 3_024_053,
  sourcesCount: 197_772,
  sourceGroups: [
    { category: 'ATS компаний', count: 4_328_200, sources: 181_511 },
    { category: 'Открытые ленты и доски', count: 1_500_530, sources: 16_173 },
    { category: 'hh.ru', count: 690_763, sources: 27 },
  ],
  topSources: [
    { name: 'hh.ru Search', count: 682_658 },
    { name: 'Fh Mycareersfuture', count: 80_092 },
  ],
  topSalaryRoles: [],
  topSkills: [{ name: 'Python', mentions: 12_400 }],
};

const LIVE = {
  updatedAt: '2027-01-01',
  activeCount: 3_024_053,
  remoteCount: 230_910,
  companies: 353_236,
  newToday: 6_612,
};

const template = readFileSync('dist/salary-market.html', 'utf8');
process.stdout.write(renderMarketReportsHub(template, REPORT, LIVE, EXTRAS));
