/**
 * B920: банк вопросов на языках сайта. Только для сервера. Переводы лежат файлами рядом с кодом
 * выпуска и читаются при первом обращении к языку: в бандле и в памяти до этого их нет.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SiteLanguageCode } from '../../shared/siteLanguages';
import type {
  InterviewProfession,
  InterviewQuestion,
  InterviewQuizItem,
} from '../../shared/interviewQuestions/types';
import { publishedInterviewProfessions } from '../../shared/interviewQuestions';
import { releaseFile } from '../releaseFile';

export type InterviewLanguage = Exclude<SiteLanguageCode, 'ru'>;

export const INTERVIEW_BANK_DIR = 'shared/interviewQuestions/locales';
export const INTERVIEW_LANGUAGES: readonly InterviewLanguage[] = ['en', 'de', 'es', 'fr', 'pt-br'];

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

const loaded = new Map<InterviewLanguage, readonly TranslatedProfession[]>();

/** Без папки любого языка сервер не должен подняться: зовётся при регистрации маршрутов. */
export function assertInterviewBankPresent(): void {
  for (const code of INTERVIEW_LANGUAGES) {
    releaseFile(`${INTERVIEW_BANK_DIR}/${code}`, import.meta.url);
  }
}

export function interviewTranslations(code: InterviewLanguage): readonly TranslatedProfession[] {
  const cached = loaded.get(code);
  if (cached) return cached;
  const dir = releaseFile(`${INTERVIEW_BANK_DIR}/${code}`, import.meta.url);
  const rows = readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(join(dir, name), 'utf8')) as TranslatedProfession);
  loaded.set(code, rows);
  return rows;
}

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
  const translated = new Map(interviewTranslations(code).map((row) => [row.slug, row]));
  return publishedInterviewProfessions().flatMap((source) => {
    const row = translated.get(source.slug);
    return row ? [toProfession(row)] : [];
  });
}
