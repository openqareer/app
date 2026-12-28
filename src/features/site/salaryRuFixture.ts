/** B921: выборка для сравнения русских страниц с разметкой до перевода. */
import type { CountryCatalog } from '../../../shared/salaryCountryCities';

export const catalog: CountryCatalog = {
  readAt: '2026-12-25T10:00:00.000Z',
  cities: [
    { slug: 'new-york', label: 'New York', count: 32893 },
    { slug: 'boston', label: 'Boston', count: 4100 },
    { slug: 'berlin', label: 'Berlin', count: 11692 },
  ],
  pay: {
    median: 135000,
    low: 100000,
    high: 175000,
    sign: '$',
    period: 'year',
    sampleSize: 1286,
    withSalary: 2000,
    readAt: '2026-12-25T10:00:00.000Z',
    sources: ['greenhouse.io', 'lever.co'],
  },
};
