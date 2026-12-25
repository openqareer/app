import { describe, expect, it } from 'vitest';
import type { BuilderResume } from '../shared/resumeBuilder/model';
import { withoutStrayLetters } from '../shared/shortSkills';
import { parseResumeContent } from '../src/features/workspace/resumeParser';
import { nameKey, sameFactText, saysSkill, sourceText } from './domain/resumeGroundingText';
import { carriesProfileSubstance, planResumeImport } from './domain/resumeImport';
import { skillKey } from './orchestration/skillRevision';
import { mergeResumeFragments } from './providers/resumeFragments';
import { setup } from './testHelpers/importEdits';

const SHORT = ['C', 'C++', 'C#', 'R', '1С'];
const SKILLS = ['Docker', ...SHORT];

const resumeText = (skills: string) => `Jordan Rivers
VP of Technology

Опыт работы
Март 2021 — настоящее время
Northwind Labs
VP of Technology
Leads the platform organisation.

Навыки
${skills}
`;
const builder = (skills: string): BuilderResume => ({
  fullName: 'Jordan Rivers',
  title: 'VP of Technology',
  city: '',
  phone: '',
  email: 'jordan@example.com',
  results: [],
  jobs: [
    {
      company: 'Northwind Labs',
      city: '',
      role: 'VP of Technology',
      start: '03.2021',
      end: '',
      current: true,
      bullets: ['Opened the second engineering hub.'],
    },
  ],
  education: [],
  skills,
  lang: 'en',
});

type Setup = Awaited<ReturnType<typeof setup>>;
const names = (t: Setup) => (t.draft().skills ?? []).map((skill) => skill.name);

describe('B960: короткие навыки проходят из любого источника', () => {
  it.each([
    ['LinkedIn', (t: Setup) => t.linkedin({ skills: SKILLS })],
    ['hh.ru', (t: Setup) => t.hh(resumeText(SKILLS.join('\n')))],
    ['файл', (t: Setup) => t.file(resumeText(SKILLS.join(', ')))],
    ['конструктор', (t: Setup) => t.builder(builder(SKILLS.join(', ')))],
  ])('%s: все на месте, повторный импорт не удваивает', async (_source, send) => {
    const t = await setup();
    await send(t);
    expect(names(t).sort()).toEqual([...SKILLS].sort());
    await send(t);
    expect(names(t).sort()).toEqual([...SKILLS].sort());
    for (const skill of SKILLS) expect(t.facts().filter((fact) => fact === skill), skill).toHaveLength(1);
  });

  it('конструктор после LinkedIn: C, C++ и C# узнаются каждый как свой', async () => {
    const t = await setup();
    await t.linkedin({ skills: ['C', 'C++'] });
    await t.builder(builder('C++, C#'));
    expect(names(t)).toEqual(['C', 'C++', 'C#']);
  });

  it('убранный C++ не возвращается и не уводит C и C#', async () => {
    const t = await setup();
    await t.linkedin({ skills: ['C', 'C++', 'C#'] });
    await t.edit((draft) => ({ ...draft, skills: draft.skills!.filter((skill) => skill.name !== 'C++') }));
    await t.linkedin({ skills: ['C', 'C++', 'C#'] });
    expect(names(t)).toEqual(['C', 'C#']);
  });
});

describe('B960: мусор навыком не становится', () => {
  it('номера страниц, знаки, пустое и чужие одиночные буквы отсеяны', () => {
    const parsed = parseResumeContent(resumeText('Docker'));
    const noise = ['1', '12', '2/3', '—', '+', '#', '++', '', ' ', 'c', 'r', 'X', 'Docker'];
    const { draft } = planResumeImport({ ...parsed, skills: noise }, { idPrefix: 'imp0123456789' });
    expect(draft.skills!.map((skill) => skill.name)).toEqual(['Docker']);
  });

  it.each([
    ['по строкам', 'D\nO\nC\nK\nE\nR\nTerraform'],
    ['через запятую', 'D, O, C, K, E, R, Terraform'],
  ])('слово, рассыпанное по буквам %s, не даёт навыков C и R', (_name, skills) => {
    expect(parseResumeContent(resumeText(skills)).skills).toEqual(['Terraform']);
  });

  it('одна посторонняя буква настоящих навыков не убирает', () => {
    expect(withoutStrayLetters(['C', 'R', 'D', 'C++'])).toEqual(['C', 'R', 'D', 'C++']);
    expect(parseResumeContent(resumeText('C, R, D, Docker')).skills).toEqual(['C', 'R', 'Docker']);
  });

  it('слово через пробелы остаётся одной строкой', () => {
    const { skills } = parseResumeContent(resumeText('D o c k e r\nTerraform'));
    expect(skills).not.toContain('C');
    expect(skills).not.toContain('R');
  });

  it('для компании, вуза и имени правило прежнее', () => {
    const parsed = parseResumeContent(resumeText('Docker'));
    const { draft } = planResumeImport({ ...parsed, education: [{ institution: 'C' }] }, { idPrefix: 'imp0123456789' });
    expect(draft.education).toEqual([]);
    const bare = { ...parsed, about: '', targetRole: '', skills: [], education: [{ institution: 'R' }] };
    expect(carriesProfileSubstance({ ...bare, fullName: 'C', experience: [{ ...parsed.experience[0]!, title: '', employer: 'C#' }] })).toBe(false);
  });
});

describe('B960: C, C++ и C# — разные навыки', () => {
  it('ключ навыка у каждого свой', () => {
    expect(new Set(['C', 'C++', 'C#'].map(skillKey)).size).toBe(3);
    expect(skillKey('Docker')).toBe('docker');
  });

  it('плюс у числа и у сертификата второй записи не создаёт', () => {
    expect(sameFactText('30+ проектов', '30 проектов')).toBe(true);
    expect(sameFactText('CompTIA A+', 'CompTIA A')).toBe(true);
    expect(sameFactText('C++', 'C')).toBe(false);
    expect(nameKey('30+ проектов')).toBe(nameKey('30 проектов'));
    expect(nameKey('Visual C++')).not.toBe(nameKey('Visual C#'));
    expect(skillKey('CompTIA A+')).toBe(skillKey('CompTIA A'));
  });

  it('ответ модели: «C++» в тексте не подтверждает «C» и «C#»', () => {
    const source = sourceText('Навыки: C++, 1С:Предприятие');
    expect(['C', 'C++', 'C#', '1С', 'R'].filter((skill) => saysSkill(source, skill))).toEqual(['C++', '1С']);
  });

  it('склейка частей длинного резюме их не сливает', () => {
    const part = (skills: string[]) => ({ ...parseResumeContent(resumeText('Docker')), skills });
    expect(mergeResumeFragments([part(['C', 'C++']), part(['C++', 'C#'])], '').skills).toEqual(['C', 'C++', 'C#']);
  });
});
