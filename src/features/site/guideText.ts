/**
 * B874: служебные подписи шаблона статьи. Без провайдера страница русская и
 * выглядит как раньше; английская отрисовка подставляет свои через контекст.
 */
import React from 'react';
import { authHrefFor } from '../../../shared/authLanguagePath';

/** Регистрация из статьи. Языки без своей страницы входа ведут на русскую. */
export function guideSignupHref(code: string): string {
  return `${authHrefFor('/signup', code)}?from=guide`;
}

export interface RelatedLink {
  readonly href: string;
  readonly title: string;
  readonly kind: string;
  readonly note?: string;
}

export interface GuideText {
  readonly source: string;
  readonly why: string;
  readonly weak: string;
  readonly strong: string;
  readonly whatWeDo: string;
  readonly signedInOnly: string;
  readonly symptomCause: string;
  readonly symptomWhen: string;
  readonly breadcrumbs: string;
  readonly home: string;
  readonly homeHref: string;
  /** Регистрация на языке статьи, с меткой источника. */
  readonly signupHref: string;
  readonly finalTitle: string;
  readonly finalText: string;
  readonly finalAction: string;
  readonly faq: string;
  readonly sources: string;
  readonly short: string;
  readonly updated: string;
  readonly contents: string;
  readonly contentsLabel: string;
  readonly readAlso: string;
  readonly hubEyebrow: string;
  readonly authorName?: string;
  readonly authorTitle?: string;
  readonly authorNote?: string;
  readonly formatDate: (iso: string) => string;
  /** Как найти «Читайте также»; без него — русские материалы и инструменты. */
  readonly related?: (entry: string) => RelatedLink | undefined;
}

export const RUSSIAN_GUIDE_TEXT: GuideText = {
  source: 'Источник',
  why: 'Почему это работает',
  weak: 'Слабо',
  strong: 'Сильнее',
  whatWeDo: 'Что делает OpenQareer',
  signedInOnly: 'После входа',
  symptomCause: 'Как понять, что дело в этом',
  symptomWhen: 'Когда это про вас',
  breadcrumbs: 'Хлебные крошки',
  home: 'Главная',
  homeHref: '/',
  signupHref: guideSignupHref('ru'),
  finalTitle: 'Начните с резюме, которое отвечает на вакансию',
  finalText: 'Тариф Free бесплатен без срока: профиль, должности и вакансии со всего рынка.',
  finalAction: 'Найти работу',
  faq: 'Вопросы и ответы',
  sources: 'Источники',
  short: 'Коротко',
  updated: 'Обновлено',
  contents: 'Содержание',
  contentsLabel: 'Содержание материала',
  readAlso: 'Читайте также',
  hubEyebrow: 'Поиск работы',
  formatDate: (iso) => {
    const [year, month, day] = iso.split('-');
    return year && month && day ? `${day}.${month}.${year}` : iso;
  },
};

export const GuideTextContext = React.createContext<GuideText>(RUSSIAN_GUIDE_TEXT);

export function useGuideText(): GuideText {
  return React.useContext(GuideTextContext);
}
