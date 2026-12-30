import { relevanceOf, type ResumeRelevance } from '../domain/resumeRelevance';
import { buildTargetedResumeSlice } from '../domain/resumeStudioTargeted';
import type {
  ResumeAssertion,
  ResumeDocument,
  TargetedResumeSlice,
} from '../domain/resumeStudioTypes';

type Lang = 'ru' | 'en';
type Line = (n: number) => string;

/** R — результат с цифрой, N — только количество, P — без цифр и не по вакансии. */
const LINES: Readonly<Record<Lang, Readonly<Record<string, Line>>>> = {
  en: {
    R: (n) =>
      `Cut delivery time by ${10 + n}% across the service organisation by rebuilding the planning, support and release processes with the leads of each unit, item ${n}.`,
    N: (n) =>
      `Ran a portfolio of ${3 + n} parallel initiatives with vendors, set the planning cadence for the service organisation and kept the owners informed, item ${n}.`,
    P: (n) =>
      `Kept paperwork for the office in order, prepared rooms for visitors and answered letters from partners and internal users, item ${n}.`,
  },
  ru: {
    R: (n) =>
      `Снизила сроки поставки на ${10 + n}% по всей сервисной службе: перестроила планирование, поддержку и выпуск вместе с руководителями подразделений, пункт ${n}.`,
    N: (n) =>
      `Вела ${3 + n} параллельных проектов с подрядчиками, задала ритм планирования сервисной службы и держала владельцев в курсе, пункт ${n}.`,
    P: (n) =>
      `Держала в порядке бумаги офиса, готовила переговорные к приходу гостей и отвечала на письма партнёров и внутренних пользователей, пункт ${n}.`,
  },
};
const ABOUT: Readonly<Record<Lang, string>> = {
  en: 'Leads technology, support and product teams in large companies. ',
  ru: 'Руковожу технологиями, поддержкой и продуктовыми командами. ',
};
const NEEDS: Readonly<Record<Lang, string>> = {
  en: 'Planning, support and release processes of a service organisation',
  ru: 'Планирование, поддержка и выпуск в сервисной службе',
};

const fact = <T extends string | boolean>(value: T, memoryId: string): ResumeAssertion<T> => ({
  value,
  memoryId,
  sourceMessageIds: ['m'],
  reviewFlags: [],
});

/** Вымышленный профиль из мест: слева последнее, в строке — его пункты. */
export function sampleResume(specs: readonly string[], lang: Lang): TargetedResumeSlice {
  const document: ResumeDocument = {
    kind: 'master',
    targetRole: 'CIO',
    contact: {
      fullName: 'Anna Sample',
      email: 'a@b.example',
      phone: '+7 900 000 00 00',
      location: null,
      links: [],
    },
    about: ABOUT[lang].repeat(5),
    experience: specs.map((spec, order) => ({
      id: `p${order}`,
      title: fact('Head', `t${order}`),
      employer: fact(`Company ${order}`, `e${order}`),
      location: null,
      startDate: fact(`${2025 - order * 2}`, `s${order}`),
      endDate: fact(`${2026 - order * 2}`, `f${order}`),
      current: fact(false, `c${order}`),
      bullets: [...spec].map((kind, index) =>
        fact(LINES[lang][kind]!(order * 6 + index), `b${order}-${index}`),
      ),
    })),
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
  return buildTargetedResumeSlice(document, { title: 'CIO', requirements: [] });
}

export const sampleVacancy = (lang: Lang): ResumeRelevance =>
  relevanceOf(
    { requirements: [{ text: NEEDS[lang] }] } as unknown as Parameters<typeof relevanceOf>[0],
    ['Skill number 1'],
  );
