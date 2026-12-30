import { describe, expect, it } from 'vitest';
import { followsPosting, saysGone } from './goneRedirects';

const url = (value: string) => new URL(value);

describe('B985: какой переход говорит «вакансии нет»', () => {
  it.each([
    ['https://job-boards.greenhouse.io/acme/jobs/4001', '/acme?error=true'],
    ['https://apply.workable.com/acme/j/19DNB0', '/oops'],
    ['https://apply.workable.com/acme/j/19DNB0', '/acme/?not_found=true'],
    [
      'https://recruiting.paylocity.com/Recruiting/Jobs/Details/123456',
      '/Recruiting/Jobs/JobNotFound',
    ],
    ['https://acme.bamboohr.com/careers/41', '/careers'],
    ['https://acme.recruitee.com/o/engineer', 'https://recruitee.com/careers_not_hosted'],
  ])('%s → %s', (from, to) => {
    expect(saysGone(url(from), new URL(to, from))).toBe(true);
  });

  it.each([
    ['https://acme.careerplug.com/jobs/3522394', '/account'],
    // Временно: доски опустели разом, ответ площадки под нагрузкой не проверен.
    ['https://acme.careerplug.com/jobs/3522394', '/'],
    // Общий переход на главную сайта площадки — так выглядит и блокировка.
    ['https://acme.careerplug.com/jobs/3522394', 'https://app.careerplug.com/'],
    ['https://acme.breezy.hr/p/abc-engineer', 'https://breezy.hr/'],
    // Переход на `/` видели только на двух страницах одной доски: мало, чтобы считать признаком.
    ['https://acme.breezy.hr/p/abc-engineer', '/'],
    ['https://acme.bamboohr.com/careers/41', 'https://www.bamboohr.com/careers'],
    ['https://acme.recruitee.com/o/engineer', 'https://recruitee.com/'],
    ['https://acme.careerplug.com/jobs/3522394', 'https://acme.r365hire.com/'],
    ['https://acme.applytojob.com/apply/abc/Sign', 'https://info.jazzhr.com/job-seekers.html'],
    ['https://acme.hireclick.com/job/123', '/jobboard'],
    ['https://acme.bamboohr.com/careers/41', '/login'],
    ['https://acme.recruitee.com/o/engineer', '/o/other'],
    ['https://job-boards.greenhouse.io/acme/jobs/4001', '/careers'],
    ['https://boards.example/acme/1000001', '/acme'],
  ])('%s → %s ничего не подтверждает', (from, to) => {
    expect(saysGone(url(from), new URL(to, from))).toBe(false);
  });

  it.each([
    ['https://boards.example/acme/1000001', '/moved/1000001', true],
    [
      'https://join.com/companies/acme/123456-manager',
      '/companies/acme/123456-finance-manager',
      true,
    ],
    ['https://boards.example/acme/1000001', '/login', false],
    ['https://acme.bamboohr.com/careers/41', 'https://elsewhere.example/careers/41', false],
  ])('идём за %s → %s: %s', (from, to, expected) => {
    expect(followsPosting(url(from), new URL(to, from))).toBe(expected);
  });
});
