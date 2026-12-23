/**
 * B874: тексты публичного сайта на одном языке. Вёрстка общая (`pages.tsx`),
 * язык — это один объект такого вида. Тип требует все поля, поэтому язык не
 * выходит наполовину переведённым.
 */
import type { TariffTierId } from '../../tariffs/tariffsData';

export interface Card {
  readonly title: string;
  readonly text: string;
}

export interface Question {
  readonly question: string;
  readonly answer: string;
}

export interface PageMeta {
  readonly title: string;
  readonly description: string;
}

export interface ChromeText {
  readonly skip: string;
  readonly brandLabel: string;
  readonly sections: string;
  readonly menu: string;
  readonly pricing: string;
  readonly faq: string;
  readonly blog: string;
  readonly support: string;
  readonly about: string;
  readonly signIn: string;
  readonly openWorkspace: string;
  readonly admin: string;
  readonly footerAbout: string;
  readonly product: string;
  readonly legal: string;
  /** Подписи правовых документов; тексты лежат под префиксом языка. */
  readonly legalLinks: readonly [
    terms: string,
    privacy: string,
    consent: string,
    disclaimer: string,
  ];
  /** Кнопка в подвале, она открывает окно выбора cookie. */
  readonly cookieSettings: string;
  readonly home: string;
  readonly breadcrumbs: string;
}

export interface TierText {
  readonly who: string;
  readonly term: string;
  readonly lead?: string;
  readonly points: readonly string[];
  readonly action: string;
}

export interface SiteContent {
  readonly chrome: ChromeText;
  readonly home: PageMeta & {
    readonly kicker: string;
    readonly heading: string;
    readonly lead: string;
    readonly primary: string;
    readonly howKicker: string;
    readonly howHeading: string;
    readonly howLead: string;
    readonly steps: readonly Card[];
    /** Блок инструментов: карточка видна, когда её страница на языке открыта (`homeTools`). */
    readonly tools: {
      readonly kicker: string;
      readonly heading: string;
      readonly calculator: Card;
      readonly resume: Card;
      readonly interviews: Card;
      readonly relocation: Card;
    };
    readonly tariffsHeading: string;
    readonly tariffsLink: string;
    readonly faqHeading: string;
    readonly faqLink: string;
    readonly faq: readonly Question[];
    readonly endHeading: string;
    readonly endText: string;
    readonly endAction: string;
  };
  readonly tariffs: PageMeta & {
    readonly kicker: string;
    readonly heading: string;
    readonly lead: string;
    readonly recommended: string;
    readonly stepsHeading: string;
    readonly steps: readonly Card[];
    readonly paymentHeading: string;
    readonly payment: readonly Question[];
  };
  readonly tiers: Readonly<Record<TariffTierId, TierText>>;
  readonly faq: PageMeta & {
    readonly heading: string;
    readonly lead: string;
    readonly topics: readonly { readonly title: string; readonly items: readonly Question[] }[];
  };
  readonly support: PageMeta & {
    readonly heading: string;
    readonly lead: string;
    readonly cards: readonly Card[];
  };
  readonly about: PageMeta & {
    readonly heading: string;
    readonly lead: string;
    readonly sections: readonly {
      readonly title: string;
      readonly paragraphs: readonly string[];
    }[];
  };
}
