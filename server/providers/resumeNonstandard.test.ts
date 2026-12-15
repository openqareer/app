import { describe, expect, it } from 'vitest';
import { planResumeImport } from '../domain/resumeImport';
import { parseResumeContent } from '../../src/features/workspace/resumeParser';
import { normalizeResumeSourceText } from '../../src/features/workspace/resumeSourceText';
import { NONSTANDARD_RESUME_TEXT } from './__fixtures__/nonstandardResume';
import { RESUME_ENCLOSING_HEADING, splitResumeIntoFragments } from './resumeFragments';
import { RESUME_FRAGMENT_INSTRUCTIONS } from './resumeStructurer';

const COMPANY_LINE = '2005- 2013 Orbita Medical Group';
const fragmentWith = (source: string, marker: string) =>
  splitResumeIntoFragments(source).find((part) => part.includes(marker)) ?? '';

describe('B811: должности под общим заголовком компании на стыке кусков', () => {
  it('кусок без заголовка компании получает его строкой-контекстом', () => {
    const fragment = fragmentWith(NONSTANDARD_RESUME_TEXT, 'Senior Field Service Manager');
    expect(fragment).toContain(`${RESUME_ENCLOSING_HEADING}: ${COMPANY_LINE}`);
  });

  it('кусок, где заголовок уже есть, контекста не получает', () => {
    const fragment = fragmentWith(NONSTANDARD_RESUME_TEXT, 'Dialaris');
    expect(fragment).not.toContain(RESUME_ENCLOSING_HEADING);
  });

  it('обычное место с обязанностями, перекрывающее следующее по годам, заголовком не считается', () => {
    const filler = Array.from({ length: 45 }, (_, i) => `- пункт ${i} ${'x'.repeat(100)}`);
    const source = [
      '2005 - 2024 Советник, Альфа',
      ...filler,
      '',
      '2010 - 2012 Консультант, Бета',
      '- пункт',
    ].join('\n');
    expect(splitResumeIntoFragments(source).join('\n')).not.toContain(RESUME_ENCLOSING_HEADING);
  });

  it('модели сказано, что это контекст, а не отдельное место', () => {
    expect(RESUME_FRAGMENT_INSTRUCTIONS).toContain(RESUME_ENCLOSING_HEADING);
  });
});

const nameOf = (fullName: string) =>
  planResumeImport(
    {
      fullName,
      contact: { links: [] },
      experience: [],
      skills: [],
      education: [],
      courses: [],
      tests: [],
      recommendations: [],
      languages: [],
      rawText: '',
    },
    { idPrefix: 'imp0000000000' },
  ).draft.candidate.fullName;

describe('B811: имя прописными в шапке', () => {
  it('приводится к обычному написанию, включая двойную фамилию', () => {
    expect(nameOf('СМИРНОВА-ЛИС ОЛЬГА')).toBe('Смирнова-Лис Ольга');
  });

  it('обычное написание и инициалы не меняются', () => {
    expect(nameOf('Ольга McDonald')).toBe('Ольга McDonald');
    expect(nameOf('JD')).toBe('JD');
  });
});

describe('B811: кириллические двойники внутри латинских названий', () => {
  it('заменяются на латиницу, русские слова остаются', () => {
    expect(normalizeResumeSourceText('MedLink./СаreLab, заявки в2с, IT-отдел')).toBe(
      'MedLink./CareLab, заявки в2с, IT-отдел',
    );
  });
});

describe('B811: разбор правилами на нестандартных заголовках', () => {
  const rules = parseResumeContent(normalizeResumeSourceText(NONSTANDARD_RESUME_TEXT));

  it('«Краткое описание резюме» — это «о себе»', () => {
    expect(rules.about).toContain('15+ лет в сервисе');
    expect(rules.about).toContain('обучение команды инженеров');
    expect(rules.about).not.toContain('Medikor');
  });

  it('«Иностранные языки» читаются строкой под дополнительной информацией', () => {
    expect(rules.languages.map((item) => item.name)).toEqual(['Английский', 'Немецкий']);
  });

  it('год в колонке перед вузом не уезжает на соседнюю запись', () => {
    expect(rules.education.map((item) => [item.institution.split(',')[0], item.endDate])).toEqual([
      ['Приволжский технический университет', '1998'],
      ['Институт экономики и управления (ВУЗ)', '2002'],
      ['Baltic Business School', '2009'],
      ['Orbita Medical Training Institute', '2006'],
    ]);
  });

  it('чего не прочитано, то пусто: ни «Компания», ни «Специалист»', () => {
    const names = rules.experience.flatMap((place) => [place.title, place.employer]);
    expect(names).not.toContain('Компания');
    expect(names).not.toContain('Специалист');
  });

  it('заголовок с двоеточием сам не становится курсом', () => {
    expect(rules.courses.map((item) => item.name).join('|')).not.toContain('ПОВЫШЕНИЕ КВАЛИФИКАЦИИ');
  });
});
