import { describe, expect, it } from 'vitest';
import { readJobPostingMicrodata } from './freehire/jsonLdPosting';

const page = (head: string): string =>
  '<div itemscope itemtype="https://schema.org/JobPosting">' +
  '<h1 itemprop="title">Data Analyst</h1>' +
  head +
  '<div itemprop="description">Build reports</div></div>';
const read = (head: string, options?: Parameters<typeof readJobPostingMicrodata>[1]) =>
  readJobPostingMicrodata(page(head), options)[0];
const meta = (property: string, value: string) =>
  `<meta itemprop="${property}" content="${value}">`;

describe('B911: значения микроразметки в атрибутах', () => {
  it('дата вида SuccessFactors читается из content', () => {
    const posting = read(meta('datePosted', 'Tue Dec 22 02:00:00 UTC 2026'));
    expect(posting?.datePosted).toBe('Tue Dec 22 02:00:00 UTC 2026');
  });

  it('дата из datetime, а не из видимого текста', () => {
    const posting = read('<time itemprop="datePosted" datetime="2026-12-01">вчера</time>');
    expect(posting?.datePosted).toBe('2026-12-01');
  });

  it('без тега даты нет, остальное как раньше', () => {
    const posting = read('');
    expect(posting).toMatchObject({ datePosted: '', location: '', description: 'Build reports' });
  });

  it('нечитаемая дата и дата в будущем не записываются', () => {
    expect(read(meta('datePosted', 'soon'))?.datePosted).toBe('');
    expect(read(meta('datePosted', '2099-01-01'))?.datePosted).toBe('');
  });

  it('город и страна из content; data-content и href не значения', () => {
    const posting = read(
      meta('addressLocality', 'Berlin') +
        meta('addressCountry', 'DE') +
        '<a itemprop="addressRegion" href="/regions/be" data-content="x">Berlin-Land</a>',
    );
    expect(posting?.location).toBe('Berlin, Berlin-Land, DE');
  });

  it('дату из атрибута можно не брать: у площадки с удалением по возрасту', () => {
    const head = meta('datePosted', '2026-01-01') + meta('addressLocality', 'Berlin');
    const posting = read(head, { attributeDate: false });
    expect(posting).toMatchObject({ datePosted: '', location: 'Berlin' });
  });
});
