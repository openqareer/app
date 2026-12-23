/**
 * B874: страницы, которые на всех языках рисует один и тот же компонент: пререндер других языков
 * берёт их отсюда, русские адреса рендерят те же компоненты (`App.tsx`). Главная стоит отдельно:
 * у неё свои метки чисел и ленты.
 */
import type { ComponentType } from 'react';
import { AboutPage } from './AboutPages';
import { aboutDescription, aboutTitle } from './aboutContent';
import { FaqPage, faqDescription, faqTitle } from './FaqPage';
import { SupportPage, supportDescription, supportTitle } from './PublicHelpPages';
import type { DocPageProps } from './PublicDocShell';
import { TariffsPage } from './TariffsPage';
import { tariffsDescription, tariffsTitle } from './tariffsPageContent';
import type { LandingStats } from '../../../shared/landingStats';

export interface TranslatedPage {
  readonly Page: ComponentType<DocPageProps & { readonly stats?: LandingStats }>;
  readonly title: () => string;
  readonly description: () => string;
  /** Стили документов (`publicDocsRoute`): те же страницы, что получают их на русском. */
  readonly docStyles: boolean;
}

export const TRANSLATED_PAGES: Readonly<Record<string, TranslatedPage>> = {
  '/tariffs': {
    Page: TariffsPage,
    title: tariffsTitle,
    description: tariffsDescription,
    docStyles: true,
  },
  '/faq': { Page: FaqPage, title: faqTitle, description: faqDescription, docStyles: true },
  '/support': {
    Page: SupportPage,
    title: supportTitle,
    description: supportDescription,
    docStyles: false,
  },
  '/about': { Page: AboutPage, title: aboutTitle, description: aboutDescription, docStyles: true },
};
