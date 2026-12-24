import { describe, expect, it } from 'vitest';
import { INTERVIEW_QUIZ_LENGTH, publishedInterviewProfessions } from '../../shared/interviewQuestions';
import { INTERVIEW_LANGUAGES as LANGUAGES, interviewTranslations } from './localized';

const SALARY_PAGE_REFERENCE =
  /salary (page|guide|section|calculator|report)|Gehalts(seite|rechner|report)|(página|sección|calculadora|informe) de (salarios?|sueldos?)|page des salaires|(página|seção|calculadora) de salários/iu;

describe('B920: translated interview bank', () => {
  it.each(LANGUAGES)('%s covers every profession, question and quiz item', (code) => {
    const source = publishedInterviewProfessions();
    const translated = new Map(interviewTranslations(code).map((row) => [row.slug, row]));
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
    const text = JSON.stringify(interviewTranslations(code));
    expect(text).not.toMatch(/[\u0400-\u04FF]/u);
    expect(text).not.toMatch(/hh\.ru|headhunter\.ru/iu);
  });

  it('keeps French punctuation on a non-breaking space', () => {
    const text = JSON.stringify(interviewTranslations('fr'));
    // Обычный пробел перед : ; ! ? » или после « переносит знак на новую строку.
    expect(text).not.toMatch(/ [:;!?»]|« /u);
  });

  it.each(LANGUAGES)('%s never sends the reader to a salary page', (code) => {
    // Страниц зарплат на языках сайта нет: отсылка к ним вела бы в никуда.
    expect(JSON.stringify(interviewTranslations(code))).not.toMatch(SALARY_PAGE_REFERENCE);
  });
});
