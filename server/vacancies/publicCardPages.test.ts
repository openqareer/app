import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { detailTextSourceFor } from './detailTextSources';
import { reasonForError } from './textFillFailures';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

/** Настоящие страницы площадок, 22.12.2026, без лишней вёрстки и персональных данных. */
const fixture = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`./fixtures/fullText/${name}`, import.meta.url)), 'utf8');
const MARKUP = /<\/?[a-z][^>]*>|&(?:nbsp|amp|lt|gt|#\d+);/i;

const PAYLOCITY = detailTextSourceFor('ats-paylocity-7186761b')!;
const HIRECLICK = detailTextSourceFor('ats-hireclick-acme')!;
const TALEO = detailTextSourceFor('ats-taleo-acme.taleo.net/2')!;

function reasonOf(read: () => unknown): string {
  try {
    read();
    return 'прочитано';
  } catch (error: unknown) {
    return reasonForError(error);
  }
}

describe('B886: карточка Paylocity', () => {
  it('без разметки вакансии текст читается из разделов страницы', () => {
    const body = PAYLOCITY.readText(fixture('paylocity-no-markup.html'));
    expect(body.startsWith('Description\nNOTE: This opportunity is full-time')).toBe(true);
    expect(body).toContain('Daily Responsibilities');
    expect(body).toContain('\n\nRequirements\n');
    expect(body.endsWith('Job Type\nFull-time')).toBe(true);
    expect(body).not.toMatch(MARKUP);
    expect(body).not.toContain('Apply');
  });

  it('оклад, которого нет в разметке, добавляется после описания', () => {
    const job = JSON.stringify({ '@type': 'JobPosting', description: '<p>Clean the hall.</p>' });
    const page =
      `<script type="application/ld+json">${job}</script>` +
      '<div class="job-listing-header">Description</div> <div><p>Clean the hall.</p></div>' +
      '<div class="job-listing-header">Salary Description</div> <div>$28.00 - $32.00 per hour</div>';
    expect(PAYLOCITY.readText(page)).toBe(
      'Clean the hall.\n\nSalary Description\n$28.00 - $32.00 per hour',
    );
  });

  it('снятая вакансия названа снятой, карточка с текстом — нет', () => {
    expect(PAYLOCITY.isGone!(fixture('paylocity-gone.html'))).toBe(true);
    expect(PAYLOCITY.readText(fixture('paylocity-gone.html'))).toBe('');
    expect(PAYLOCITY.isGone!(fixture('paylocity-no-markup.html'))).toBe(false);
    expect(PAYLOCITY.isGone!(fixture('paylocity-card.html'))).toBe(false);
  });

  it('описания на карточке нет — пусто; страница не карточка — сбой чтения', () => {
    const empty = '<div class="job-listing-header">Job Type</div> <div>Full-time</div>';
    expect(PAYLOCITY.readText(empty)).toBe('');
    expect(reasonOf(() => PAYLOCITY.readText('<h1>Maintenance</h1>'))).toBe('bad_body');
  });
});

describe('B886: карточка HireClick', () => {
  it('разметка с переводами строк внутри читается целиком, оклад — после неё', () => {
    const body = HIRECLICK.readText(fixture('hireclick-newlines.html'));
    expect(body.startsWith("Automotive Central's Team needs someone like you")).toBe(true);
    expect(body).toContain('$15 - $30 an hour');
    expect(body.endsWith('Compensation\nUp to $30 per hour')).toBe(true);
    expect(body).not.toMatch(MARKUP);
  });

  it('адрес ведёт на общий список — вакансия снята', () => {
    expect(HIRECLICK.isGone!(fixture('hireclick-board.html'))).toBe(true);
    expect(HIRECLICK.isGone!(fixture('hireclick-newlines.html'))).toBe(false);
    expect(HIRECLICK.isGone!(fixture('hireclick-card.html'))).toBe(false);
    expect(reasonOf(() => HIRECLICK.readText('<h1>Maintenance</h1>'))).toBe('bad_body');
  });
});

describe('B886: карточка Taleo', () => {
  const page = (name: string) =>
    `<input type="hidden" name="ftlpageid" id="ftlpageid" value="${name}" />`;

  it('страница «вакансия недоступна» закрывает вакансию, закрытый раздел — нет', () => {
    const gone = page('unavaibleRequisitionPage');
    expect(TALEO.isGone!(gone)).toBe(true);
    expect(TALEO.readText(gone)).toBe('');
    const closed = '<title>Career Section Unavailable</title>';
    expect(TALEO.isGone!(closed)).toBe(false);
    expect(reasonOf(() => TALEO.readText(closed))).toBe('bad_body');
    const card = `${page('requisitionDescriptionPage')}<div id="requisitionDescriptionInterface">`;
    expect(TALEO.isGone!(card)).toBe(false);
    expect(TALEO.readText(card)).toBe('');
  });
});

describe('B886: исход карточки по странице', () => {
  async function outcome(html: string) {
    const absent: string[] = [];
    const expired: string[] = [];
    const id = 'ats-paylocity-7186761b:1';
    const card = {
      id,
      title: 'Clerk',
      company: 'Acme',
      description: '',
      requiredSkills: [],
      url: 'https://recruiting.paylocity.com/Recruiting/Jobs/Details/1',
    } as unknown as UnifiedVacancy;
    const backfill = new WorkdayDescriptionBackfill({
      pool: {
        loadVacanciesWithoutFullText: (_source, _limit, exclude) =>
          exclude.includes(id) ? [] : [card],
        mergeSourceSlice: () => undefined,
        markExpired: (ids) => expired.push(...ids),
        textAbsent: (vacancies) => void absent.push(...vacancies.map((vacancy) => vacancy.id)),
      },
      sourceIds: () => ['ats-paylocity-7186761b'],
      fetchDetail: async () => ({ status: 200, payload: html }),
    });
    const { gone, failed, failedBy } = await backfill.step();
    return { absent: absent.length, expired: expired.length, gone, failed, failedBy };
  }

  it('снятая закрывается, непонятная страница не получает отметку «описания нет»', async () => {
    expect(await outcome(fixture('paylocity-gone.html'))).toMatchObject({ expired: 1, absent: 0 });
    expect(await outcome('<h1>Maintenance</h1>')).toMatchObject({
      absent: 0,
      expired: 0,
      failedBy: { 'ats-paylocity': { bad_body: 1 } },
    });
  });
});
