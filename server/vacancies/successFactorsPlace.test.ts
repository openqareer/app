import { describe, expect, it } from 'vitest';
import { readJobPostingMicrodata } from './freehire/jsonLdPosting';

const URL_STUTTGART =
  'https://jobs.acme.com/job/Stuttgart-%28Senior%29-Consultant-70567/1271058601/';
const street = (value: string): string =>
  '<span itemprop="jobLocation" itemscope><span itemprop="address" itemscope>' +
  `<meta itemprop="streetAddress" content="${value}"></span></span>`;
const geo = (value: string): string => `<span class="jobGeoLocation">${value} </span>`;
const page = (body: string, shell = 'jobDisplayShell'): string =>
  `<div class="${shell}" itemscope itemtype="http://schema.org/JobPosting">` +
  `<h1 itemprop="title">Consultant</h1>${body}<div itemprop="description">Text</div></div>`;
const location = (body: string, pageUrl: string = URL_STUTTGART, shell?: string) =>
  readJobPostingMicrodata(page(body, shell), { pageUrl })[0]?.location;

describe('B911: место на карточке SuccessFactors', () => {
  it('видимое поле главнее адреса офиса', () => {
    expect(location(street('Eschborn, DE, 65760') + geo('Stuttgart, DE, 70567'))).toBe(
      'Stuttgart, DE, 70567',
    );
  });

  it('несколько мест сохраняются все, значок внутри не мешает', () => {
    const pin = '<span class="jobGeoLocationPin glyphicon" aria-hidden="true"></span>';
    expect(location(geo('Stuttgart, DE') + geo(`${pin}Eschborn, DE`) + geo('Stuttgart, DE'))).toBe(
      'Stuttgart, DE; Eschborn, DE',
    );
  });

  it('streetAddress берётся, когда город есть в адресе страницы', () => {
    expect(location(street('Stuttgart, DE, 70567'))).toBe('Stuttgart, DE, 70567');
    const hanoi = 'https://jobs.acme.com/job/TP_-H%E1%BB%93-Ch%C3%AD-Minh-Chuyen-vien/1/';
    expect(location(street('TP. Ho Chi Minh, VN'), hanoi)).toBe('TP. Ho Chi Minh, VN');
    const taichung = `https://jobs.acme.com/job/${encodeURIComponent('台中，台灣-工程師')}/2/`;
    expect(location(street('台中，台灣, TW'), taichung)).toBe('台中，台灣, TW');
  });

  it('офис компании и город вакансии расходятся: место пустое', () => {
    const koeln = 'https://jobs.acme.com/job/K%C3%B6ln-Initiativbewerbung-50678/3/';
    expect(location(street('Eschborn, DE, 65760'), koeln)).toBe('');
  });

  it('без адреса страницы, с кодом страны или городом в имени хоста — пусто', () => {
    expect(location(street('Stuttgart, DE'), '')).toBe('');
    expect(location(street('SG'), 'https://jobs.acme.com/job/SG-Manager/4/')).toBe('');
    expect(location(street('Berlin, DE'), 'https://berlin.acme.com/job/Manager/5/')).toBe('');
  });

  it('Remote, Multiple locations, Various и пустая запятая не город', () => {
    for (const value of ['Remote', 'Multiple locations', 'Various', ',', ' , ']) {
      expect(location(geo(value))).toBe('');
    }
    expect(location(geo('Remote, DE'))).toBe('');
  });

  it('поля города и страны из разметки остаются главными', () => {
    const marked = '<meta itemprop="addressLocality" content="Berlin">';
    expect(location(marked + geo('Stuttgart, DE'))).toBe('Berlin');
  });

  it('страница другой системы не меняется', () => {
    const body = street('Stuttgart, DE') + geo('Stuttgart, DE');
    expect(location(body, URL_STUTTGART, 'job-page')).toBe('');
  });
});
