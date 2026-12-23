import { describe, expect, it } from 'vitest';
import { splitSkill } from './skillSplit';

const SAID =
  'Технологии: TypeScript, React, Node.js, Prisma, Docker, Nginx, Caddy, S3. Знаю SEO и GEO, 152-ФЗ и GDPR. Led Research and Development, Health, Safety & Environment, Planning, Budgeting and Forecasting. Знаю Excel, Word и PowerPoint.';

describe('один навык на строку', () => {
  it.each([
    ['TypeScript, React, Next.js', ['TypeScript', 'React', 'Next.js']],
    ['Node.js, Fastify', ['Node.js', 'Fastify']],
    ['PostgreSQL, SQLite & Prisma', ['PostgreSQL', 'SQLite', 'Prisma']],
    ['PostgreSQL, SQLite and Prisma', ['PostgreSQL', 'SQLite', 'Prisma']],
    ['Nginx & Caddy', ['Nginx', 'Caddy']],
    ['GitHub Actions, S3', ['GitHub Actions', 'S3']],
    ['SEO & GEO', ['SEO', 'GEO']],
    ['152-ФЗ и GDPR', ['152-ФЗ', 'GDPR']],
    ['macOS / iOS', ['macOS', 'iOS']],
    ['Root Cause & Acceptance Testing', ['Root Cause Analysis', 'Acceptance Testing']],
    ['Закупки, логистика', ['Закупки', 'Логистика']],
    ['Excel & Word', ['Excel', 'Word']],
    ['Microsoft Word, Excel и PowerPoint', ['Microsoft Word', 'Excel', 'PowerPoint']],
  ])('%s', (name, parts) => {
    expect(splitSkill(name, SAID)).toEqual(parts);
  });

  it.each([
    'P&L Management',
    'Data Quality & Deduplication',
    'CI/CD',
    'Health & Safety',
    'Health, Safety & Environment',
    'Research and Development',
    'Mergers & Acquisitions',
    'IT & Operations Management',
    'Large Language Models (GPT, Claude)',
    'CI / CD',
    'TCP / IP',
    'Planning, Budgeting and Forecasting',
    'Монтаж, наладка и ремонт оборудования',
    'Приём, хранение и отпуск товаров',
    'Управление рисками, изменениями и качеством',
    'Управление персоналом, качеством',
    'Excel, включая сводные таблицы',
    'Продажи и маркетинг',
    'Приёмка и отгрузка',
    'Организация приёмки и отгрузки товара',
  ])('%s остаётся целым', (name) => {
    expect(splitSkill(name, SAID)).toEqual([name]);
  });
});
