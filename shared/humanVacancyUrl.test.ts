import { describe, expect, it } from 'vitest';
import { humanVacancyUrl } from './humanVacancyUrl';

const OLD = 'https://myjobs.adp.com/24hrfitnesscareers/cx/job/5001245760706';
const NEW = 'https://myjobs.adp.com/24hrfitnesscareers/cx/job-details?reqId=5001245760706';

describe('humanVacancyUrl (B911, ADP MyJobs)', () => {
  it('старый адрес, открывающий пустую страницу, заменяется рабочим', () => {
    expect(humanVacancyUrl(OLD)).toBe(NEW);
    expect(humanVacancyUrl(`${OLD}/`)).toBe(NEW);
  });

  it('параметры и якорь после номера не теряются', () => {
    expect(humanVacancyUrl(`${OLD}?c=1&d=a%20b#top`)).toBe(`${NEW}&c=1&d=a%20b#top`);
  });

  it.each([
    NEW,
    'https://myjobs.adp.com/24hrfitnesscareers/cx/job-listing',
    'https://workforcenow.adp.com/mascsr/default/mdf/recruitment/recruitment.html?cid=1&jobId=2',
    'https://boards.greenhouse.io/reddit/jobs/1',
    'https://example.com/myjobs.adp.com/a/cx/job/1',
    'не адрес',
    '',
  ])('не трогает %s', (url) => {
    expect(humanVacancyUrl(url)).toBe(url);
  });
});
