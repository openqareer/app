import { describe, expect, it } from 'vitest';
import { provenBy, withProofOf, type ResumeRelevance } from './resumeRelevance';
import { withoutRepeats } from './resumeRepeats';
import { fitVacancyResume, RECENT_FIRST } from './resumeSheetVolume';
import { buildTargetedResumeSlice } from './resumeStudioTargeted';
import type { ResumeAssertion, ResumeDocument, ResumeExperience } from './resumeStudioTypes';

const fact = <T extends string | boolean>(value: T, memoryId: string): ResumeAssertion<T> => ({
  value,
  memoryId,
  sourceMessageIds: ['m'],
  reviewFlags: [],
});

const FRESH =
  'Ran a group of delivery squads across planning, design, testing and support through weekly releases, a 700+ item backlog, quality gates and customer reviews.';
const EARLIER =
  'Managed delivery squads (planning, designers, testing, support) through weekly releases, a 700+ item backlog, quality gates, and customer reviews.';

function place(
  id: string,
  [from, to]: readonly [string, string | null],
  bullets: readonly string[],
): ResumeExperience {
  return {
    id,
    title: fact('Head', `${id}-t`),
    employer: fact(`Company ${id}`, `${id}-e`),
    location: null,
    startDate: fact(from, `${id}-s`),
    endDate: to ? fact(to, `${id}-f`) : null,
    current: fact(to === null, `${id}-c`),
    description: null,
    bullets: bullets.map((value, index) => fact(value, `${id}-${index}`)),
  };
}

const profile = (experience: readonly ResumeExperience[]): ResumeDocument => ({
  kind: 'master',
  targetRole: 'COO',
  contact: {
    fullName: 'Мария Пример',
    email: 'a@b.example',
    phone: null,
    location: null,
    links: [],
  },
  about: null,
  experience,
  skills: [],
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
  length: { lines: 1, pages: 1, linesPerPage: 50 },
});

const NOW = ['2026-07', null] as const;
const SINCE_LAST_YEAR = ['Nov 2025', null] as const;
const told = (document: ResumeDocument) =>
  document.experience.map(({ bullets }) => bullets.map(({ value }) => value));

describe('B964: один факт у двух параллельных мест', () => {
  it('остаётся один раз, у более свежего места', () => {
    const own = 'Built the warehouse planning service for three regions.';
    const source = profile([place('a', NOW, [FRESH]), place('b', SINCE_LAST_YEAR, [own, EARLIER])]);
    const { document, repeats } = withoutRepeats(source);
    expect(told(document)).toEqual([[FRESH], [own]]);
    expect(repeats.map(({ gone, kept }) => [gone.value, kept.value])).toEqual([[EARLIER, FRESH]]);
  });

  it.each([
    ['места шли одно за другим', ['2022-01', '2025-10'] as const, EARLIER],
    ['даты места не прочитаны', ['давно', null] as const, EARLIER],
    ['одно началось в месяц ухода с другого', ['2024-01', '2026-07'] as const, EARLIER],
    ['числа разные', SINCE_LAST_YEAR, EARLIER.replace('700', '300')],
    ['совпала только пара слов', SINCE_LAST_YEAR, 'Opened 2 delivery hubs and hired support.'],
  ])('%s: оба пункта на месте', (_name, period, bullet) => {
    const source = profile([place('a', NOW, [FRESH]), place('b', period, [bullet])]);
    expect(withoutRepeats(source)).toEqual({ document: source, repeats: [] });
  });

  it.each([
    [
      'чисел нет',
      FRESH.replace('a 700+ item backlog, ', ''),
      EARLIER.replace('a 700+ item backlog, ', ''),
    ],
    [
      'одинаковые слова о разном рынке',
      'Запустил мобильное приложение банка для розничных клиентов на рынке Казахстана',
      'Запустил мобильное приложение банка для корпоративных клиентов на рынке Узбекистана',
    ],
    [
      'к факту добавлено много нового',
      FRESH,
      `${EARLIER.slice(0, -1)}, opened regional offices and trained partner companies.`,
    ],
  ])('%s: оба пункта на месте', (_name, fresh, earlier) => {
    const source = profile([place('a', NOW, [fresh]), place('b', SINCE_LAST_YEAR, [earlier])]);
    expect(withoutRepeats(source)).toEqual({ document: source, repeats: [] });
  });

  it('более свежее место — начатое позже, где бы оно ни стояло', () => {
    const source = profile([place('b', SINCE_LAST_YEAR, [EARLIER]), place('a', NOW, [FRESH])]);
    expect(told(withoutRepeats(source).document)).toEqual([[], [FRESH]]);
  });

  it('требование подтверждал убранный повтор: теперь его подтверждает оставшийся пункт', () => {
    const repeat = withoutRepeats(
      profile([place('a', NOW, [FRESH]), place('b', SINCE_LAST_YEAR, [EARLIER])]),
    ).repeats;
    const evidence = [{ requirement: 'r1', factId: 'b-0', quote: 'x', weight: 1 }];
    const relevance = withProofOf({ requirements: [], evidence, mustHaves: ['r1'] }, repeat);
    expect([...provenBy(relevance, FRESH, 'a-0')]).toEqual(['r1']);
  });

  it('прежний отбор повторы не трогает: одобренное по нему узнаётся', () => {
    const source = profile([place('a', NOW, [FRESH]), place('b', SINCE_LAST_YEAR, [EARLIER])]);
    const slice = buildTargetedResumeSlice(source, { title: 'COO', requirements: [] });
    const relevance = { requirements: [], evidence: [], mustHaves: [] };
    const shown = (rule?: typeof RECENT_FIRST) =>
      told(fitVacancyResume(slice, relevance, new Date(), rule).document).flat();
    expect(shown(RECENT_FIRST)).toEqual([FRESH, EARLIER]);
    expect(shown()).toEqual([FRESH]);
  });

  it('оставшийся пункт отвечает вакансии: показан всегда, когда помещается', () => {
    const relevance: ResumeRelevance = {
      requirements: ['delivery squads'],
      evidence: [{ requirement: 'r1', factId: 'a-0', quote: FRESH, weight: 1 }],
      mustHaves: [],
    };
    const strong = (n: number, extra: number) =>
      `Cut order processing time by ${11 + n}% by moving routes and shifts to one shared plan${' with every regional partner'.repeat(extra)}.`;
    const outcomes = new Set<boolean>();
    for (let extra = 0; extra < 12; extra += 1) {
      const lines = (from: number) =>
        Array.from({ length: 4 }, (_, index) => strong(from + index, extra));
      const older = Array.from({ length: 5 }, (_, index) =>
        place(`o${index}`, [`${2022 - index}-01`, `${2022 - index}-12`], lines(8 + index * 4)),
      );
      const source = profile([
        place('a', NOW, [FRESH, ...lines(0)]),
        place('b', SINCE_LAST_YEAR, [EARLIER, ...lines(4)]),
        ...older,
      ]);
      const slice = buildTargetedResumeSlice(source, { title: 'COO', requirements: [] });
      const { document, pages, trimmed } = fitVacancyResume(slice, relevance);
      const shown = told(document).flat();
      expect(shown).not.toContain(EARLIER);
      expect(pages).toBeLessThanOrEqual(2);
      const has = shown.includes(FRESH);
      const free = 102 - document.length.lines;
      if (!has) expect(free, `длина ${extra}`).toBeLessThan(Math.ceil(FRESH.length / 78));
      if (trimmed.length > 1) outcomes.add(has);
    }
    expect(outcomes).toEqual(new Set([true, false]));
  });
});
