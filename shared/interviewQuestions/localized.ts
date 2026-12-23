/** B920: банк вопросов на языках сайта. Только для сервера: в сборку приложения не входит. */
import type { SiteLanguageCode } from '../siteLanguages';
import german from './locales/de';
import english from './locales/en';
import spanish from './locales/es';
import french from './locales/fr';
import portuguese from './locales/pt-br';
import type { InterviewProfession, InterviewQuestion, InterviewQuizItem } from './types';
import { publishedInterviewProfessions } from './index';

export type InterviewLanguage = Exclude<SiteLanguageCode, 'ru'>;

/** Перевод одной профессии: без замеров каталога, они относятся только к русской странице. */
export interface TranslatedProfession {
  readonly slug: string;
  readonly label: string;
  readonly questions: readonly {
    readonly id: string;
    readonly kind: string;
    readonly question: string;
    readonly checks: string;
    readonly strong: string;
    readonly weak?: string;
    readonly topic?: string;
  }[];
  readonly quiz: readonly InterviewQuizItem[];
}

export const INTERVIEW_TRANSLATIONS: Readonly<
  Record<InterviewLanguage, readonly TranslatedProfession[]>
> = { en: english, de: german, es: spanish, fr: french, 'pt-br': portuguese };

function toProfession(row: TranslatedProfession): InterviewProfession {
  return {
    slug: row.slug,
    label: row.label,
    genitive: row.label,
    questions: row.questions.map(({ topic: _topic, kind, ...question }) => ({
      ...question,
      kind: kind as InterviewQuestion['kind'],
    })),
    quiz: row.quiz,
  };
}

/** Профессии языка в порядке русского банка; без перевода или без русской публикации их нет. */
export function localizedInterviewProfessions(
  code: InterviewLanguage,
): readonly InterviewProfession[] {
  const translated = new Map(INTERVIEW_TRANSLATIONS[code].map((row) => [row.slug, row]));
  return publishedInterviewProfessions().flatMap((source) => {
    const row = translated.get(source.slug);
    return row ? [toProfession(row)] : [];
  });
}
