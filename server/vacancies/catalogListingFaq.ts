/**
 * B569: «О вакансиях <роли> в <городе>» (mockup 08). Answers use only numbers
 * counted from the list; the salary answer exists only when a median does.
 */
import { interviewProfession, interviewProfessionPath } from '../../shared/interviewQuestions';
import { salaryRolePath } from '../../shared/salaryMarketPublic';
import { isRussianInterface } from '../../shared/i18n/dates';
import { t } from '../../shared/i18n/t';
import { catalogLanguage, siteHref } from './catalogSiteLinks';
import { catalogNumber } from './catalogCopy';
import { escapeHtml } from './catalogHtml';
import type { ListingExtras } from './catalogListingHtml';
import { type Names } from './catalogListingNames';
import type { CatalogPage } from './vacancyCatalogPage';

interface Item {
  readonly question: string;
  /** Trusted HTML: built from escaped parts below. */
  readonly answerHtml: string;
}

/** «Подробнее по городам» под ответом о зарплате; без страницы на этом языке — без ссылки. */
const moreByCity = (path: string): string => {
  const href = siteHref(path);
  return href ? ` <a href="${escapeHtml(href)}">${escapeHtml(t('Подробнее по городам'))}</a>.` : '';
};

function salaryItem(
  names: Names,
  role: string | undefined,
  { stats, figures, localMedian }: ListingExtras,
): Item | undefined {
  const question =
    names.roleDat && names.placePrep
      ? t('Сколько платят {role} в {place}?', { role: names.roleDat, place: names.placePrep })
      : t('Сколько платят в этих вакансиях?');
  const salaryPath = (role && stats?.salaryPage ? salaryRolePath(role) : undefined) ?? '/salaries';
  if (figures?.median) {
    const answer = t('Медиана вилок — {median}\u00a0₽ в месяц, по {sample} вакансиям.', {
      median: catalogNumber(figures.median.rubPerMonth),
      sample: catalogNumber(figures.median.sample),
    });
    return { question, answerHtml: `${escapeHtml(answer)}${moreByCity(salaryPath)}` };
  }
  if (localMedian) {
    const answer = t('Медиана вилок — {median} {period}, по {sample} вакансиям.', {
      median: localMedian.value,
      period: localMedian.period,
      sample: catalogNumber(localMedian.sample),
    });
    return { question, answerHtml: `${escapeHtml(answer)}${moreByCity(salaryPath)}` };
  }
  // B918: на другом языке без медианы в валюте страны вопроса о зарплате нет.
  if (!catalogLanguage() && stats && stats.withSalary > 0) {
    // Меньше 30 вилок: медианы нет, говорим только, сколько вакансий называют зарплату.
    const answer = t('Зарплата указана в {count} вакансиях.', {
      count: catalogNumber(stats.withSalary),
    });
    return { question, answerHtml: `${escapeHtml(answer)}${moreByCity(salaryPath)}` };
  }
  return undefined;
}

function countItem(page: CatalogPage, names: Names): Item {
  const question =
    names.roleGen && names.placePrep
      ? t('Сколько вакансий {role} сейчас в {place}?', {
          role: names.roleGen,
          place: names.placePrep,
        })
      : t('Сколько вакансий сейчас в этом разделе?');
  const values = { count: page.total, shown: catalogNumber(page.total) };
  // B918: в корне другого языка это сумма по городам этого языка.
  const answer =
    catalogLanguage() && !page.listing
      ? t(
          '{count, plural, one {{shown} вакансия в городах из списка: с открытых площадок и сайтов работодателей.} few {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.} many {{shown} вакансий в городах из списка: с открытых площадок и сайтов работодателей.} other {{shown} вакансии в городах из списка: с открытых площадок и сайтов работодателей.}}',
          values,
        )
      : t(
          '{count, plural, one {{shown} вакансия с открытых площадок и сайтов работодателей.} few {{shown} вакансии с открытых площадок и сайтов работодателей.} many {{shown} вакансий с открытых площадок и сайтов работодателей.} other {{shown} вакансии с открытых площадок и сайтов работодателей.}}',
          values,
        );
  return { question, answerHtml: escapeHtml(answer) };
}

/** Страницы с разбором вопросов есть только на русском. */
function interviewItem(role: string | undefined): Item | undefined {
  const profession = role && isRussianInterface() ? interviewProfession(role) : undefined;
  if (!profession) return undefined;
  const count = profession.questions.length;
  const link = t(
    '{count, plural, one {# вопрос на собеседовании {role}} few {# вопроса на собеседовании {role}} many {# вопросов на собеседовании {role}} other {# вопроса на собеседовании {role}}}',
    { count, role: profession.genitive },
  );
  return {
    question: t('Какие вопросы зададут на собеседовании?'),
    answerHtml:
      `<a href="${escapeHtml(interviewProfessionPath(profession.slug))}">${escapeHtml(link)}</a> ` +
      escapeHtml(t('с разбором сильного ответа и тем, что проверяет работодатель.')),
  };
}

function items(page: CatalogPage, names: Names, extras: ListingExtras): Item[] {
  const role = page.listing?.role;
  const salary = page.listing ? salaryItem(names, role, extras) : undefined;
  const apply: Item = {
    question: t('Как откликнуться?'),
    answerHtml: escapeHtml(
      t(
        'Отклик подаётся на сайте работодателя по ссылке из вакансии. В OpenQareer ИИ собирает резюме, письмо и ответы на анкету под вакансию, а приложение для Mac и Windows отправляет отклик в одно нажатие.',
      ),
    ),
  };
  const interview = interviewItem(role);
  return [
    ...(page.partial ? [] : [countItem(page, names)]),
    ...(salary ? [salary] : []),
    apply,
    ...(interview ? [interview] : []),
  ];
}

export function listingFaq(page: CatalogPage, names: Names, extras: ListingExtras = {}): string {
  if (page.total === 0) return '';
  const all = items(page, names, extras);
  const half = Math.ceil(all.length / 2);
  const render = (list: readonly Item[], offset: number) =>
    '<div>' +
    list
      .map(
        (item, index) =>
          `<details class="lv-q"${offset + index === 0 ? ' open' : ''}><summary>${escapeHtml(item.question)}</summary><div class="lv-a">${item.answerHtml}</div></details>`,
      )
      .join('') +
    '</div>';
  const title =
    names.roleGen && names.placePrep
      ? t('О вакансиях {role} в {place}', { role: names.roleGen, place: names.placePrep })
      : t('О вакансиях этого раздела');
  return (
    '<section class="lv-sec" aria-labelledby="cat-faq-h"><div class="ps-wrap">' +
    `<div class="lv-sh"><div><span class="ps-label">${escapeHtml(t('Вопросы'))}</span><h2 id="cat-faq-h">${escapeHtml(title)}</h2></div></div>` +
    `<div class="lv-faq">${render(all.slice(0, half), 0)}${render(all.slice(half), half)}</div></div></section>`
  );
}
