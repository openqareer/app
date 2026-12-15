import { describe, expect, it } from 'vitest';
import { MARKDOWN_LAYOUT_RESUME } from '../../src/features/workspace/resumePdfLayoutFixtures';
import { parseResumeContent } from '../../src/features/workspace/resumeParser';
import { preferStructuredResume } from './resumeStructuring';

/**
 * B811: the model read roles nested under one employer and left the employer empty for all but
 * the first. The rules had it: the same role, the same employer.
 */
describe('B811: работодатель, которого модель не назвала, берётся у правил по той же должности', () => {
  const rules = parseResumeContent(MARKDOWN_LAYOUT_RESUME);
  const withoutEmployers = (employerOf: (index: number) => string) => ({
    ...rules,
    experience: rules.experience.map((place, index) => ({ ...place, employer: employerOf(index) })),
  });

  it('пустой работодатель заполняется, а названный не из строк этого места заменяется', () => {
    const structured = withoutEmployers((index) => (index === 6 ? 'Грузовик Плюс' : ''));
    const merged = preferStructuredResume(structured, rules);
    const employers = merged.experience.map((place) => place.employer);
    expect(employers[6]).toBe('Северная Дистрибуция');
    expect(employers[7]).toBe('Северная Дистрибуция');
    expect(employers[8]).toBe('Северная Дистрибуция');
    expect(employers[0]).toBe('Грузовик Плюс');
  });

  it('укороченная моделью должность находит своё место у правил', () => {
    const shortened = { ...rules.experience[7], title: 'Руководитель проекта «Новый склад Омск»', employer: '' };
    const merged = preferStructuredResume({ ...rules, experience: [shortened] }, rules);
    expect(merged.experience.find((place) => place.title.includes('Новый склад'))?.employer).toBe('Северная Дистрибуция');
  });

  it('должность, которой у правил нет, работодателя не получает', () => {
    const structured = {
      ...rules,
      experience: [
        { ...rules.experience[7], title: 'Совсем другая должность', employer: '', startDate: undefined, endDate: undefined },
      ],
    };
    const merged = preferStructuredResume(structured, rules);
    expect(merged.experience.find((place) => place.title.includes('Совсем другая'))).toBeUndefined();
    expect(merged.experience.map((place) => place.title)).not.toContain('Совсем другая должность');
  });

  it('имя заглавными буквами записывается как имя', () => {
    const merged = preferStructuredResume({ ...rules, fullName: 'ТИМОФЕЕВ ДЕНИС' }, rules);
    expect(merged.fullName).toBe('Тимофеев Денис');
    expect(preferStructuredResume({ ...rules, fullName: 'Ivan McDonald' }, rules).fullName).toBe('Тимофеев Денис');
  });
});
