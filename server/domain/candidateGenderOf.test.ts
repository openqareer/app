import { describe, expect, it } from 'vitest';
import { candidateGenderOf } from './candidateGenderOf';
import { EMPTY_RESUME_DRAFT } from './resumeDraft';

const of = (fullName: string, about: string, ...statements: string[]) =>
  candidateGenderOf(
    { candidate: { ...EMPTY_RESUME_DRAFT.candidate, fullName, about } },
    statements.map((statement) => ({ statement })),
  );

describe('род кандидата (B981)', () => {
  it('сначала — как человек пишет о себе, даже если имя говорит другое', () => {
    expect(of('Иван Петров', 'Руководила отделом продаж.')).toBe('female');
    expect(of('Анна Ким', '', 'Внедрил CRM в трёх филиалах')).toBe('male');
  });

  it('слова о другом человеке не в счёт: решает имя', () => {
    expect(of('Пётр Сидоров', 'Отделом руководила Анна.', 'Руководила отделом Анна')).toBe('male');
  });

  it('обе формы в профиле: решает имя, а без имени рода нет', () => {
    const both = ['Руководил отделом продаж', 'Руководила отделом закупок'];
    expect(of('Анна Ким', '', ...both)).toBe('female');
    expect(of('Саша', '', ...both)).toBeUndefined();
  });
});
