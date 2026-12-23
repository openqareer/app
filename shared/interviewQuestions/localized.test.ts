import { describe, expect, it } from 'vitest';
import { INTERVIEW_QUIZ_LENGTH, publishedInterviewProfessions } from './index';
import { INTERVIEW_TRANSLATIONS, type InterviewLanguage } from './localized';

const LANGUAGES = Object.keys(INTERVIEW_TRANSLATIONS) as InterviewLanguage[];

const SALARY_PAGE_REFERENCE =
  /salary (page|guide|section|calculator|report)|Gehalts(seite|rechner|report)|(página|sección|calculadora|informe) de (salarios?|sueldos?)|page des salaires|(página|seção|calculadora) de salários/iu;

describe('B920: translated interview bank', () => {
  it.each(LANGUAGES)('%s covers every profession, question and quiz item', (code) => {
    const source = publishedInterviewProfessions();
    const translated = new Map(INTERVIEW_TRANSLATIONS[code].map((row) => [row.slug, row]));
    expect(translated.size).toBe(source.length);
    for (const profession of source) {
      const row = translated.get(profession.slug)!;
      expect(
        row.questions.map((question) => [question.id, question.kind]),
        profession.slug,
      ).toEqual(profession.questions.map((question) => [question.id, question.kind]));
      expect(row.quiz).toHaveLength(INTERVIEW_QUIZ_LENGTH);
      expect(row.quiz.map((item) => [item.correct, item.options.length])).toEqual(
        profession.quiz.map((item) => [item.correct, item.options.length]),
      );
    }
  });

  it.each(LANGUAGES)('%s has no Russian text and no hh.ru', (code) => {
    const text = JSON.stringify(INTERVIEW_TRANSLATIONS[code]);
    expect(text).not.toMatch(/[\u0400-\u04FF]/u);
    expect(text).not.toMatch(/hh\.ru|headhunter\.ru/iu);
  });

  it.each(LANGUAGES)('%s never sends the reader to a salary page', (code) => {
    // Страниц зарплат на языках сайта нет: отсылка к ним вела бы в никуда.
    expect(JSON.stringify(INTERVIEW_TRANSLATIONS[code])).not.toMatch(SALARY_PAGE_REFERENCE);
  });
});
