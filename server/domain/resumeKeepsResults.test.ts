import { describe, expect, it } from 'vitest';
import { relevanceOf } from './resumeRelevance';
import { isResult } from './resumeResult';
import { fitVacancyResume, RECENT_FIRST } from './resumeSheetVolume';
import { buildTargetedResumeSlice } from './resumeStudioTargeted';
import type { ResumeAssertion, ResumeDocument, ResumeExperience } from './resumeStudioTypes';

const fact = <T extends string | boolean>(value: T, memoryId: string): ResumeAssertion<T> => ({
  value,
  memoryId,
  sourceMessageIds: ['m'],
  reviewFlags: [],
});
const VERBS = [
  'Cut delivery time by',
  'Raised customer satisfaction by',
  'Reduced operating cost by',
  'Grew recurring revenue by',
  'Lowered incident volume by',
];
/** R — результат с цифрой, N — только количество, P — без цифр. */
const LINE: Readonly<Record<string, (n: number) => string>> = {
  R: (n) =>
    `${VERBS[n % 5]} ${10 + ((n * 7) % 60)}% across the service organisation by rebuilding the planning, support and release processes with the leads of each unit, item ${n}.`,
  N: (n) =>
    `Ran a portfolio of ${3 + (n % 9)} parallel initiatives with vendors and internal units, set the reporting cadence and kept the owners informed on progress, item ${n}.`,
  P: (n) =>
    `Set up regular planning with the heads of units, described the processes and kept documentation for partners and internal users up to date, item ${n}.`,
};
const ABOUT =
  'Leads technology, support and product teams in large companies and startups. '.repeat(5);

function place(spec: string, order: number, first: number): ResumeExperience {
  const id = `p${order + 1}`;
  const year = 2025 - order * 2;
  return {
    id,
    title: fact('Head', `${id}-t`),
    employer: fact(`Company ${id}`, `${id}-e`),
    location: null,
    startDate: fact(`${year}`, `${id}-s`),
    endDate: fact(`${year + 1}`, `${id}-f`),
    current: fact(false, `${id}-c`),
    description: fact(
      'Company of several hundred people, product and service units in three countries, reporting to the chief executive and the board.',
      `${id}-d`,
    ),
    bullets: [...spec].map((kind, index) => fact(LINE[kind]!(first + index), `${id}-${index}`)),
  };
}

/** Профиль из мест: слева последнее, в строке — его пункты. */
function profile(specs: readonly string[]): ResumeDocument {
  const firstOf = (order: number) => specs.slice(0, order).join('').length + 1;
  return {
    kind: 'master',
    targetRole: 'CIO',
    contact: {
      fullName: 'Мария Пример',
      email: 'a@b.example',
      phone: null,
      location: null,
      links: [],
    },
    about: ABOUT,
    experience: specs.map((spec, order) => place(spec, order, firstOf(order))),
    skills: Array.from({ length: 24 }, (_, index) => ({
      id: `s${index}`,
      name: `Skill number ${index}`,
    })),
    projects: [],
    education: [],
    courses: [],
    certifications: [],
    languages: [],
    unknowns: [],
    conventions: {
      country: null,
      packVersion: null,
      reverseChronological: true,
      maxPages: null,
      recommendedBulletsPerRole: null,
      photo: 'omitted',
      discriminatoryPii: 'omitted',
    },
    length: { lines: 1, pages: 1, linesPerPage: 45 },
  };
}

const NOW = new Date('2026-12-25T00:00:00.000Z');
const fit = (specs: readonly string[], rule?: typeof RECENT_FIRST) =>
  fitVacancyResume(
    buildTargetedResumeSlice(profile(specs), { title: 'CIO', requirements: [] }),
    relevanceOf(null, ['Skill number 1']),
    NOW,
    rule,
  );
const counts = ({ document }: ReturnType<typeof fit>) =>
  document.experience.map(({ bullets }) => bullets.length);
const results = ({ document }: ReturnType<typeof fit>) =>
  document.experience.flatMap(({ bullets }) => bullets).filter(({ value }) => isResult(value))
    .length;

const WEAK_RECENT = ['NPPP', 'PPPP', 'RNPP', 'RRRRNP', 'RRRRNP', 'RRRNNP', 'RRPP'];
const ALL_STRONG = Array.from({ length: 7 }, () => 'RRRRNP');

describe('B964: отбор под две страницы бережёт результаты', () => {
  it('новое место без результатов уступает строки сильным прежним местам', () => {
    const before = fit(WEAK_RECENT, RECENT_FIRST);
    const after = fit(WEAK_RECENT);
    expect(after.pages).toBe(2);
    expect(results(after)).toBeGreaterThan(results(before));
    const byPlace = counts(after);
    expect(Math.min(...byPlace.slice(0, 3))).toBeGreaterThanOrEqual(2);
    expect(Math.min(...byPlace)).toBeGreaterThanOrEqual(1);
    expect(byPlace[5]).toBeGreaterThan(counts(before)[5]!);
  });

  it.each([
    ['результаты у всех мест поровну', ['RRNPP', 'RRNPP', 'RRNPP', 'RRNPP', 'RNPP']],
    ['чисел почти нет', ['PPPPPP', 'PPPPPP', 'NPPPPP', 'PPPPPP', 'PPPP', 'PPPP']],
    ['два длинных места', ['RRRRRNNPPPPP', 'RRRNNPPPPPPP']],
    ['короткий профиль', ['RNP', 'NPP']],
  ])('%s: резюме прежнее', (_name, specs) => {
    expect(fit(specs)).toEqual(fit(specs, RECENT_FIRST));
  });

  it('все места сильные: результатов не меньше, чем было', () => {
    const after = fit(ALL_STRONG);
    expect(after.pages).toBe(2);
    expect(results(after)).toBeGreaterThanOrEqual(results(fit(ALL_STRONG, RECENT_FIRST)));
  });

  it('меняется только отбор: порядок мест и пунктов и сам текст прежние', () => {
    const source = profile(WEAK_RECENT).experience;
    const { document } = fit(WEAK_RECENT);
    expect(document.experience.map(({ id }) => id)).toEqual(source.map(({ id }) => id));
    for (const [order, item] of document.experience.entries()) {
      const kept = new Set(item.bullets.map(({ memoryId }) => memoryId));
      expect(item.bullets).toEqual(
        source[order]!.bullets.filter(({ memoryId }) => kept.has(memoryId)),
      );
    }
  });
});
