import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { detailTextSourceFor } from './detailTextSources';
import { markTextAbsent, prepareTextAbsentCheck, TEXT_ABSENT_TABLE } from './textAbsent';

const BOARD = 'ats-coveto-k60788';
const PATH = '/job-junior-legal-advisor-w-m-d-contracting-wien-1154.html';

function card(url: string, sourceId = BOARD): UnifiedVacancy {
  const at = '2026-12-30T08:00:00.000Z';
  return {
    id: `${sourceId}:1154`,
    fingerprint: `${sourceId}:1154`,
    title: 'Junior Legal Advisor',
    company: 'Acme',
    description: 'Wien',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'career_site', sourceId, sourceUrl: url, observedAt: at },
    publishedAt: at,
    status: 'active',
  };
}
const detailUrl = (url: string) => detailTextSourceFor(BOARD)!.detailUrl(BOARD, card(url));

describe('B911: адрес карточки Coveto на домене работодателя', () => {
  it('страница спрашивается на хосте своей доски', () => {
    expect(detailUrl(`https://jobs.evopeople.at${PATH}`)).toBe(`https://k60788.coveto.de${PATH}`);
    expect(detailUrl(`https://k60788.coveto.de${PATH}`)).toBe(`https://k60788.coveto.de${PATH}`);
  });

  it('другой путь и не https не берутся', () => {
    expect(detailUrl('https://jobs.evopeople.at/karriere/1154')).toBeUndefined();
    expect(detailUrl('https://jobs.evopeople.at/public/jobs/')).toBeUndefined();
    expect(detailUrl(`http://jobs.evopeople.at${PATH}`)).toBeUndefined();
  });

  it('отметка «нет текста», поставленная из-за фильтра, больше не действует', () => {
    const database = new DatabaseSync(':memory:');
    database.exec(`${TEXT_ABSENT_TABLE}
      CREATE TABLE vacancy_text_need (id TEXT PRIMARY KEY);
      CREATE TABLE detail_text_priority (vacancy_id TEXT PRIMARY KEY);`);
    const absent = prepareTextAbsentCheck(database);
    // Прежняя отметка: версия 2 и поля записи, без особого признака площадки.
    const oldMark = (vacancy: UnifiedVacancy) =>
      createHash('sha1')
        .update(
          JSON.stringify([
            2,
            vacancy.title,
            vacancy.company,
            vacancy.location,
            vacancy.description,
            vacancy.url,
          ]),
        )
        .digest('hex')
        .slice(0, 16);
    const coveto = card(`https://jobs.evopeople.at${PATH}`);
    const other = card('https://k1.bamboohr.com/careers/1', 'ats-bamboohr-k1');
    const insert = database.prepare('INSERT INTO vacancy_text_absent VALUES (?, ?, ?)');
    for (const vacancy of [coveto, other]) insert.run(vacancy.id, oldMark(vacancy), Date.now());
    expect(absent(coveto)).toBe(false);
    expect(absent(other)).toBe(true);
    markTextAbsent(database, [coveto], Date.now());
    expect(absent(coveto)).toBe(true);
    database.close();
  });
});
