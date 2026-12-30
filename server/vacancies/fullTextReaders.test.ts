import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { normalizeAtsBoard } from './atsBoardAdapters';
import { fetchBamboohrBoard } from './bamboohrBoardFetch';
import { detailTextSourceFor } from './detailTextSources';
import { readJobPostingMicrodata } from './freehire/jsonLdPosting';
import { peopleforceDescription } from './peopleforceText';
import { htmlToFeedText } from '../connectors/feedText';

/** Настоящие ответы площадок, 22.12.2026, без персональных данных. */
const fixture = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`./fixtures/fullText/${name}`, import.meta.url)), 'utf8');

const CONTEXT = { observedAt: '2026-12-22T00:00:00.000Z', sourceName: 'Employer' };
const MARKUP = /<\/?[a-z][^>]*>|&(?:nbsp|amp|lt|gt|#\d+);/i;

describe('B886: полный текст из ответа площадки', () => {
  it('Personio: все разделы XML с заголовками, без разметки', () => {
    const [vacancy] = normalizeAtsBoard('ats-personio-newgen', fixture('personio.xml'), CONTEXT);
    const body = vacancy?.fullDescription ?? '';
    const order = ['Ihre Aufgaben', 'kanalübergreifende', 'Ihr Profil', 'Warum wir?', 'Dodgeball'];
    const places = order.map((part) => body.indexOf(part));
    expect(places).not.toContain(-1);
    expect([...places].sort((a, b) => a - b)).toEqual(places);
    expect(body).not.toMatch(MARKUP);
    expect(vacancy?.title).toBe('Online-Marketing-Mangager (m/w/d)');
  });

  it('Personio: вакансия без разделов не выдаёт сводку полей за полный текст', () => {
    const xml =
      '<workzag-jobs><position><id>1</id><name>QA</name><department>IT</department></position></workzag-jobs>';
    const [vacancy] = normalizeAtsBoard('ats-personio-x', xml, CONTEXT);
    expect(vacancy?.description).toBe('IT');
    expect(vacancy?.fullDescription).toBeUndefined();
  });

  const bamboohrPayload = async (detailStatus: number) => {
    const fake = (async (url: string) =>
      url.endsWith('/careers/list')
        ? new Response(
            JSON.stringify({ result: [{ id: '40', jobOpeningName: 'Fitness Business Coach' }] }),
          )
        : new Response(fixture('bamboohr-detail.json'), {
            status: detailStatus,
          })) as unknown as typeof fetch;
    return fetchBamboohrBoard('npe', fake);
  };

  it('BambooHR: опрос доски сохраняет текст карточки целиком и текстом', async () => {
    const [vacancy] = normalizeAtsBoard('ats-bamboohr-npe', await bamboohrPayload(200), CONTEXT);
    const body = vacancy?.fullDescription ?? '';
    expect(body.startsWith('PLEASE NOTE THIS IS A VIRTUAL POSITION')).toBe(true);
    expect(body).toContain('Which of our core values is your favorite');
    expect(body.endsWith('We look forward to receiving your application.')).toBe(true);
    expect(body).not.toMatch(MARKUP);
  });

  it('BambooHR: карточка не ответила — полного текста нет, его дочитает чтец', async () => {
    const [vacancy] = normalizeAtsBoard('ats-bamboohr-npe', await bamboohrPayload(500), CONTEXT);
    expect(vacancy?.fullDescription).toBeUndefined();
    const source = detailTextSourceFor('ats-bamboohr-npe')!;
    expect(source.detailUrl('ats-bamboohr-npe', { url: vacancy!.url })).toBe(
      'https://npe.bamboohr.com/careers/40/detail',
    );
    const body = source.readText(JSON.parse(fixture('bamboohr-detail.json')));
    expect(body).toContain('Which of our core values is your favorite');
    expect(body).not.toMatch(MARKUP);
    for (const url of ['https://other.bamboohr.com/careers/40', 'https://evil.com/careers/40'])
      expect(source.detailUrl('ats-bamboohr-npe', { url })).toBeUndefined();
  });

  it('PeopleForce: текст читается из новой вёрстки от начала до конца', () => {
    const body = htmlToFeedText(peopleforceDescription(fixture('peopleforce.html')));
    expect(body.startsWith('TRUEPLAY')).toBe(true);
    expect(body).toContain('Java 21+');
    expect(body.endsWith('Competitive financial compensation')).toBe(true);
    expect(peopleforceDescription('<div class="col-lg-8"><p>Old layout</p></div>')).toContain(
      'Old layout',
    );
    expect(peopleforceDescription('<div class="other">x</div>')).toBe('');
  });

  it('микроразметка с незакрытым тегом читается до первого закрывающего, вакансия не теряется', () => {
    const page =
      '<div itemscope itemtype="https://schema.org/JobPosting">' +
      '<h1 itemprop="title">Аналитик <h1></h1>' +
      '<div itemprop="description"><div>Задачи и условия</div>';
    const [posting] = readJobPostingMicrodata(page);
    expect(posting?.title).toBe('Аналитик');
    expect(posting?.description).toBe('Задачи и условия');
  });

  it('SuccessFactors: вложенный span не обрывает текст на первой фразе', () => {
    const [posting] = readJobPostingMicrodata(fixture('successfactors.html'));
    expect(posting?.title).toBe('ANALISTA DATA');
    const body = posting?.description ?? '';
    expect(body.startsWith('Misión del Cargo')).toBe(true);
    expect(body).toContain('Áreas de Responsabilidad');
    expect(body.endsWith('Administración de Bases de Datos no Estructuradas')).toBe(true);
  });

  it.each([
    {
      sourceId: 'ats-coveto-k60546',
      url: 'https://k60546.coveto.de/job-lkw-fahrer-mit-kranschein-m-w-d-ettlingen-1939.html',
      file: 'coveto-card.html',
      parts: ['Wir suchen DICH ab sofort!', 'WIR BIETEN', 'Wir freuen uns auf Sie!'],
    },
    {
      sourceId: 'ats-hireclick-myconceptdentistry',
      url: 'https://myconceptdentistry.hireclick.com/jb/associate-dentist/view/235603',
      file: 'hireclick-card.html',
      parts: ['Associate Dentist', 'motivated', 'We look forward to hearing from you!'],
    },
    {
      sourceId: 'ats-paylocity-0005a0af-b8ae-4a24-9ae3-458109fffbda',
      url: 'https://recruiting.paylocity.com/Recruiting/Jobs/Details/2380845',
      file: 'paylocity-card.html',
      parts: [
        'Description',
        'At Positive Leaps',
        'Requirements',
        'unless doing so would result in an undue hardship.',
      ],
    },
    {
      sourceId: 'ats-join-31674',
      url: 'https://join.com/companies/31674/16991588-aushilfen-m-w-d-fuer-freizeit-erlebniswelt',
      file: 'join-card.html',
      parts: ['Willkommen im 7th Space', 'Teamevents', 'Dich kennenzulernen!'],
    },
    {
      sourceId: 'ats-paycom-dca055f4210b7923b2d4a5e0e90a34ed',
      url: 'https://www.paycomonline.net/v4/ats/web.php/portal/dca055f4210b7923b2d4a5e0e90a34ed/jobs/299362',
      file: 'paycom-card.html',
      parts: ['Job Details:', 'POSITION QUALIFICATIONS', 'Ability to maintain confidentiality.'],
    },
    {
      sourceId: 'ats-breezy-kelsus-inc',
      url: 'https://kelsus-inc.breezy.hr/p/fd2af5364749-data-engineer',
      file: 'breezy-card.html',
      parts: [
        "We're hiring a highly motivated Data Engineer",
        'Responsibil',
        'Benefits:',
        'data processing and management solutions!',
      ],
    },
  ])('$sourceId: публичная карточка даёт текст от начала до конца', (card) => {
    const source = detailTextSourceFor(card.sourceId)!;
    expect(source.detailUrl(card.sourceId, { url: card.url })).toBe(card.url);
    const foreign = card.url.replace(/^https:\/\/[^/]+/, 'https://evil.com');
    // Coveto называет страницу на домене работодателя: запрос всё равно уходит на хост доски.
    const asked = card.sourceId.startsWith('ats-coveto-') ? card.url : undefined;
    expect(source.detailUrl(card.sourceId, { url: foreign })).toBe(asked);
    expect(source.detailUrl(card.sourceId, { url: new URL(card.url).origin })).toBeUndefined();
    const body = source.readText(fixture(card.file));
    const places = card.parts.map((part) => body.indexOf(part));
    expect(places[0]).toBe(0);
    expect([...places].sort((a, b) => a - b)).toEqual(places);
    expect(body.endsWith(card.parts.at(-1)!)).toBe(true);
    expect(body).not.toMatch(MARKUP);
  });

  it('Breezy без разметки вакансии: описание берётся со страницы, меню и отклик нет', () => {
    const page =
      '<title>Manager</title><div class="container" id="description"><ul><li>Job Openings</li></ul>' +
      '<div class="description"><p>Lead the program.</p><div><ul><li>Plan events</li></ul></div></div>' +
      '<div class="apply-container">Apply To Position</div></div>';
    const body = detailTextSourceFor('ats-breezy-uclawsf')!.readText(page);
    expect(body).toMatch(/^Lead the program\.\s+\S*\s*Plan events$/);
    expect(detailTextSourceFor('ats-coveto-k1')!.readText(page)).toBe('');
  });

  it('семейства на одном хосте называют его, чтобы темп был общим', () => {
    const hostOf = (sourceId: string) => detailTextSourceFor(sourceId)?.family?.host;
    expect(hostOf('ats-paylocity-1')).toBe('recruiting.paylocity.com');
    expect(hostOf('ats-join-1')).toBe('join.com');
    expect(hostOf('ats-paycom-1')).toBe('www.paycomonline.net');
    expect(hostOf('ats-breezy-1')).toBeUndefined();
  });
});
