import { describe, expect, it } from 'vitest';
import type { ApplyTarget } from '../../../../../shared/applyTarget';
import { knownAtsAddress } from '../../../../../shared/atsForm';
import { atsAddressOf, ownSiteReason } from './atsTarget';

const target = (channel: ApplyTarget['channel'], formUrl: string, more = {}): ApplyTarget => ({
  channel,
  url: formUrl,
  formUrl,
  origin: 'url',
  ...more,
});

describe('адрес формы работодателя', () => {
  it.each([
    'https://boards.greenhouse.io/acme/jobs/1',
    'https://jobs.ashbyhq.com/acme/1/application',
    'https://jobs.lever.co/acme/1/apply',
    'https://apply.workable.com/acme/j/1/apply/',
    'https://acme.recruitee.com/o/dev/c/new',
    'https://acme.teamtailor.com/jobs/1/applications/new',
    'https://acme.na.teamtailor.com/jobs/1/applications/new',
    'https://acme.pinpointhq.com/postings/1/applications/new',
    'https://acme.breezy.hr/p/0123456789ab-dev/apply',
    'https://acme.bamboohr.com/careers/90',
    'https://jobs.smartrecruiters.com/acme/744000145449249',
    'https://recruiting.paylocity.com/Recruiting/Jobs/Apply/4664734',
    'https://jobs.dayforcehcm.com/en-US/acme/candidateportal/jobs/3268/apply',
  ])('%s', (url) => {
    expect(atsAddressOf(target('site', url), null)?.url).toBe(url);
  });

  it('JazzHR — известная площадка, а не чужой сайт', () => {
    const url = 'https://acme.applytojob.com/apply/AbCdEf/Engineer';
    expect(knownAtsAddress(url)?.host).toBe('acme.applytojob.com');
  });

  it('Manatal — известная площадка', () => {
    const url = 'https://www.careers-page.com/acme-hr/job/63698R9W/apply';
    expect(knownAtsAddress(url)?.host).toBe('www.careers-page.com');
  });

  it.each(['de', 'com'])('Personio (.%s) — известная площадка', (zone) => {
    const host = `acme.jobs.personio.${zone}`;
    expect(knownAtsAddress(`https://${host}/job/2732827`)?.host).toBe(host);
  });

  it.each(['com', 'eu', 'in', 'com.au'])('Zoho Recruit (.%s) — известная площадка', (zone) => {
    const host = `acme.zohorecruit.${zone}`;
    expect(knownAtsAddress(`https://${host}/jobs/Careers/1`)?.host).toBe(host);
  });

  it.each([
    'site',
    'teamtailor',
    'recruitee',
    'greenhouse',
    'ashby',
    'personio',
    'oracle',
  ] as const)('сайт работодателя (%s) приложение разбирает само по странице', (channel) => {
    const url = 'https://careers.acme.example/jobs/1';
    expect(atsAddressOf(target(channel, url), null)).toEqual({
      url,
      host: 'careers.acme.example',
    });
  });

  it.each(['board', 'indeed', 'email', 'workday', 'icims', 'hh', 'linkedin', 'telegram'] as const)(
    'свой путь или аккаунт (%s): чужую страницу приложение не открывает',
    (channel) => {
      const url = 'https://careers.acme.example/jobs/1';
      expect(atsAddressOf(target(channel, url), url)).toBeNull();
    },
  );

  it('нешифрованные адреса и нераскрытый трекер не открываются', () => {
    expect(atsAddressOf(target('site', 'http://jobs.lever.co/acme/1'), null)).toBeNull();
    expect(atsAddressOf(target('site', 'https://u:p@acme.example/jobs/1'), null)).toBeNull();
    expect(atsAddressOf(null, 'https://acme.example/jobs/1')).toBeNull();
    const tracker = target('site', 'https://jobs.lever.co/acme/1', { needsRedirect: true });
    expect(atsAddressOf(tracker, null)).toBeNull();
  });

  it('доска из параметров вакансии не берётся, форма доски приходит с сервера', () => {
    const site = 'https://acme.example/jobs/1?gh_jid=1&board=evil';
    // Приложению уходит только адрес: доску оно берёт со страницы, не из параметра.
    expect(atsAddressOf(target('greenhouse', site), site)).toEqual({
      url: site,
      host: 'acme.example',
    });
    const form = 'https://job-boards.greenhouse.io/embed/job_app?for=acme&token=1';
    expect(atsAddressOf(target('greenhouse', form), site)).toEqual({
      url: form,
      host: 'job-boards.greenhouse.io',
    });
  });

  it.each([
    ['site', 'other'],
    ['oracle', 'other'],
    ['personio', 'other'],
    ['indeed', 'other'],
    ['board', 'other'],
    ['workday', 'account_required'],
    ['icims', 'account_required'],
    ['email', 'email'],
    ['telegram', 'telegram'],
  ] as const)('%s: отклик встаёт в очередь «отправить самому»', (channel, reason) => {
    expect(ownSiteReason(target(channel, 'https://a.example/'))).toBe(reason);
  });

  it('hh.ru и LinkedIn идут своим путём, нераскрытый трекер не остаётся тупиком', () => {
    expect(ownSiteReason(target('hh', 'https://hh.ru/vacancy/1'))).toBeNull();
    expect(ownSiteReason(target('linkedin', 'https://linkedin.com/jobs/view/1'))).toBeNull();
    const tracker = target('board', 'https://a.example/', { needsRedirect: true });
    expect(ownSiteReason(tracker)).toBe('other');
    expect(ownSiteReason(null)).toBeNull();
  });
});
