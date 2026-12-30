import { describe, expect, it } from 'vitest';
import { relevanceOf, relevanceScore, type ResumeRelevance } from './resumeRelevance';
import { isResultBullet } from './resumeResult';
import { fitVacancyResume, KEEP_RESULTS } from './resumeSheetVolume';
import type { ResumeProject, TargetedResumeSlice } from './resumeStudioTypes';
import { provenLifting, resumeVacancyEdits, shownEdits, tailorResumeSlice } from './resumeVacancyEdits';
import { sampleResume } from '../testHelpers/longResumeProfile';
import { NO_EDIT_CHOICES } from '../../shared/resumeVacancyEdits';

const NOW = new Date('2026-12-30T00:00:00.000Z');
const claim = (value: string, memoryId: string) => ({ value, memoryId, sourceMessageIds: ['m'], reviewFlags: [] });

/** Десять вымышленных профилей: слева последнее место, в строке — его пункты. */
const PROFILES: Readonly<Record<string, readonly string[]>> = {
  'слабые последние': ['NPPP', 'PPPP', 'RNPP', 'RRRRNP', 'RRRRNP', 'RRRNNP', 'RRPP'],
  'все сильные': Array.from({ length: 7 }, () => 'RRRRNP'),
  'двенадцать мест': Array.from({ length: 12 }, () => 'RRRNP'),
  'без результатов': Array.from({ length: 9 }, () => 'NNPPPP'),
  короткий: ['RNP', 'NPP'],
  'десять коротких': Array.from({ length: 10 }, () => 'RNP'),
  'два длинных': ['RRRRRNNPPPPP', 'RRRNNPPPPPPP'],
  'сильное только старое': ['NPPP', 'NPPP', 'NPPP', 'NPPP', 'RRRRRR'],
  'сильное только новое': ['RRRRRR', 'NPPP', 'NPPP', 'NPPP', 'NPPP'],
  'только количества': Array.from({ length: 7 }, () => 'NNNNPP'),
};
const VACANCIES: Readonly<Record<string, string>> = {
  сервис: 'Планирование, поддержка и выпуск в сервисной службе',
  подрядчики: 'Проекты с подрядчиками и ритм планирования',
  офис: 'Бумаги офиса, переговорные и письма партнёров',
  руководство: 'Перестроить процессы вместе с руководителями подразделений',
  'чужая вакансия': 'Сварка трубопроводов',
};
const TOPICS = [
  'Портал подрядчиков: проекты и ритм планирования',
  'Сервисная служба: поддержка и выпуск',
  'Переговорные офиса и письма партнёров',
];
const PROJECTS: readonly ResumeProject[] = TOPICS.map((topic, index) => ({
  id: `project-${index}`,
  name: claim(topic, `pn${index}`),
  description: claim(`${topic}. Kubernetes. `.repeat(6).trim(), `pd${index}`),
  employer: null,
  startDate: null,
  endDate: null,
  skills: [],
}) as unknown as ResumeProject);

const withProjects = (specs: readonly string[]): TargetedResumeSlice => {
  const slice = sampleResume(specs, 'ru');
  return { ...slice, document: { ...slice.document, projects: PROJECTS } };
};
const relevanceTo = (text: string): ResumeRelevance =>
  relevanceOf({ requirements: [{ text }] } as unknown as Parameters<typeof relevanceOf>[0], ['Kubernetes']);

type Fitted = ReturnType<typeof fitVacancyResume>;
const results = ({ document }: Fitted) => document.experience.flatMap(({ bullets }) => bullets).filter(isResultBullet).length;
const projectIds = ({ document }: Fitted) => (document.projects ?? []).map(({ id }) => id);
const score = (relevance: ResumeRelevance, { name, description }: ResumeProject) =>
  relevanceScore(relevance, `${name.value} ${description?.value ?? ''}`);

const CASES = Object.entries(PROFILES).flatMap(([profile, specs]) =>
  Object.entries(VACANCIES).map(([vacancy, text]) => [profile, vacancy, specs, text] as const),
);

describe('B990: измеримый результат важнее лишнего проекта', () => {
  it.each(CASES)('%s · %s: результатов не меньше, лучший проект на месте', (_profile, _vacancy, specs, text) => {
    const slice = withProjects(specs);
    const relevance = relevanceTo(text);
    const before = fitVacancyResume(slice, relevance, NOW, KEEP_RESULTS);
    const after = fitVacancyResume(slice, relevance, NOW);
    expect(results(after)).toBeGreaterThanOrEqual(results(before));
    expect(after.pages).toBeLessThanOrEqual(2);
    const best = Math.max(...PROJECTS.map((project) => score(relevance, project)));
    const kept = PROJECTS.filter(({ id }) => projectIds(after).includes(id));
    expect(kept.some((project) => score(relevance, project) === best)).toBe(true);
  });

  it('там, где места не хватало, проект уступает результатам', () => {
    const slice = withProjects(PROFILES['двенадцать мест']!);
    const relevance = relevanceTo(VACANCIES['сервис']!);
    const before = fitVacancyResume(slice, relevance, NOW, KEEP_RESULTS);
    const after = fitVacancyResume(slice, relevance, NOW);
    expect(results(after)).toBeGreaterThan(results(before));
    expect(projectIds(after).length).toBeLessThan(projectIds(before).length);
  });

  it('хватает места: проекты остаются все', () => {
    const after = fitVacancyResume(withProjects(PROFILES['короткий']!), relevanceTo(VACANCIES['сервис']!), NOW);
    expect(projectIds(after)).toHaveLength(PROJECTS.length);
  });
});

describe('B990: правки идут от разбора вакансии', () => {
  const slice = sampleResume(['RNP'], 'ru');
  const [place] = slice.document.experience;
  const paperwork = place!.bullets.find(({ memoryId }) => memoryId === 'b0-2')!;
  const relevance = relevanceOf(
    {
      requirements: [{ id: 'r1', text: 'Порядок в документах офиса и работа с гостями', label: 'Документооборот' }],
      result: { assessments: [{ requirementId: 'r1', status: 'matched', evidence: [{ factId: 'b0-2', quote: paperwork.value }] }] },
    } as unknown as Parameters<typeof relevanceOf>[0],
    [],
  );
  const lifting = (texts = {}) => provenLifting(slice, relevance, { texts });
  const order = (choices = NO_EDIT_CHOICES, by = lifting(choices.texts)) =>
    tailorResumeSlice(slice, choices, by).document.experience[0]!.bullets.map(({ memoryId }) => memoryId);

  it('пункт, который разбор подтвердил, встаёт выше остальных, но ниже результата', () => {
    expect(resumeVacancyEdits(slice, NO_EDIT_CHOICES, lifting())).toMatchObject([
      { id: `${place!.id}:b0-2`, why: 'Документооборот' },
    ]);
    expect(order()).toEqual(['b0-0', 'b0-2', 'b0-1']);
    expect(slice.document.experience[0]!.bullets.map(({ memoryId }) => memoryId)).toEqual(['b0-0', 'b0-1', 'b0-2']);
  });

  it('свой текст кандидата остаётся и у пункта, который больше не поднимается', () => {
    const own = `${place!.id}:b0-0`;
    const known = { ...relevance, evidence: relevance.evidence.map((item) => ({ ...item, factId: 'b0-0', quote: '' })) };
    const choices = { ...NO_EDIT_CHOICES, texts: { [own]: 'Ускорила поставки.' } };
    const by = provenLifting(slice, known, choices);
    expect(tailorResumeSlice(slice, choices, by).document.experience[0]!.bullets[0]!.value).toBe('Ускорила поставки.');
    expect(order(choices, by)).toEqual(['b0-0', 'b0-1', 'b0-2']);
    expect(resumeVacancyEdits(slice, choices, by).map(({ id }) => id)).toEqual([own]);
  });

  it('в списке только правки, которые видны; отменённую можно вернуть, даже если пункт не поместился', () => {
    const id = `${place!.id}:b0-2`;
    const shown = tailorResumeSlice(slice, NO_EDIT_CHOICES, lifting()).document;
    const without = {
      ...shown,
      experience: shown.experience.map((item) => ({
        ...item,
        bullets: item.bullets.filter(({ memoryId }) => memoryId !== 'b0-2'),
      })),
    };
    const listed = (choices: typeof NO_EDIT_CHOICES, document: typeof shown) =>
      shownEdits(resumeVacancyEdits(slice, choices, lifting()), slice, document).map((edit) => edit.id);
    expect(listed(NO_EDIT_CHOICES, shown)).toEqual([id]);
    expect(listed(NO_EDIT_CHOICES, without)).toEqual([]);
    expect(listed({ ...NO_EDIT_CHOICES, cancelled: [id] }, without)).toEqual([id]);
  });
});
