/**
 * Тексты страниц «О проекте» и автора. Факты о возможностях и границах взяты
 * из CAPABILITIES и BOUNDARIES в shared/aeoSurface.ts; тест `aboutContent.test.ts`
 * держит их в рамках продукта (без обещаний результата и без цен).
 */
import { ABOUT_PATH, AUTHOR_PAGE_PATH } from '../../../shared/author';

export const ABOUT_TITLE = 'О проекте openqareer: сервис, автор и принципы';
export const ABOUT_DESCRIPTION =
  'openqareer помогает выбрать роль и подготовить отклик: должности по опыту, зарплаты и вакансии с процентом совпадения. Кто делает сервис и по каким принципам.';
export const ABOUT_LEAD =
  'openqareer помогает выбрать роль и подготовить отклик: показывает должности, на которые вы проходите, зарплаты по ним и вакансии с процентом совпадения. Отправляете отклики и общаетесь с работодателем вы сами.';

export const ABOUT_CAPABILITIES: readonly string[] = [
  'Разбирает резюме в единую базу фактов и показывает, какие роли подтверждаются опытом уже сейчас и каких навыков не хватает.',
  'Собирает вакансии с прямых досок компаний, открытых лент, hh.ru и LinkedIn, сводит дубли в одну карточку и считает процент совпадения с резюме.',
  'Готовит резюме и сопроводительное письмо под вакансию строго из подтверждённых фактов, без выдуманного опыта. Вы проверяете, правите и отправляете отклик сами.',
];

export interface AboutPrinciple {
  readonly text: string;
  readonly link?: { readonly label: string; readonly href: string };
}

export const ABOUT_PRINCIPLES: readonly AboutPrinciple[] = [
  {
    text: 'Не обещаем интервью, оффер, трудоустройство или визу: решение о найме принимает компания.',
  },
  {
    text: 'Резюме и письмо готовятся из подтверждённых вами фактов. Вы проверяете их и отправляете отклик сами.',
  },
  {
    text: 'Каждая цифра в отчётах названа с источником, датой и размером выборки.',
    link: { label: 'Как мы считаем', href: '/reports#method' },
  },
  { text: 'Данные принадлежат кандидату: их можно выгрузить и удалить вместе с аккаунтом.' },
];

export const AUTHOR_TITLE = 'Алексей Денисов, основатель openqareer: материалы автора';
export const AUTHOR_DESCRIPTION =
  'Алексей Денисов, основатель openqareer: пятнадцать лет руководил технологиями и ИТ-операциями. Все статьи блога и материалы для кандидата одним списком.';
export const AUTHOR_PHOTO_ALT = 'Алексей Денисов, основатель openqareer';
export const LINKEDIN_LABEL = 'LinkedIn';
export const AUTHOR_MATERIALS_LABEL = 'Все материалы автора';

export { ABOUT_PATH, AUTHOR_PAGE_PATH };
