import { describe, expect, it } from 'vitest';
import { sheetFromDocument } from '../../src/features/b640/apply/model/resumeSheet';
import type { VacancyFitView } from '../../shared/vacancyFit';
import { countPdfPages, renderResumePdf } from '../resumeBuilder/resumePdf';
import { relevanceOf } from './resumeRelevance';
import { isResult } from './resumeResult';
import { fitVacancyResume } from './resumeSheetVolume';
import { buildTargetedResumeSlice } from './resumeStudioTargeted';
import type { ResumeAssertion, ResumeDocument, ResumeExperience } from './resumeStudioTypes';

const fact = <T extends string | boolean>(value: T, memoryId: string): ResumeAssertion<T> => ({
  value,
  memoryId,
  sourceMessageIds: ['m'],
  reviewFlags: [],
});
const PROOF =
  'Managed nine direct reports, among them two department heads and five service owners.';
const LONG_PROOF =
  `${PROOF} ${'Held weekly reviews with every head and their deputies. '.repeat(12)}`.trim();
const result = (n: number) =>
  `Cut delivery time by ${10 + n}% across the service organisation by rebuilding the planning, support and release processes with every unit, item ${n}.`;

function place(order: number, bullets: readonly string[]): ResumeExperience {
  const id = `p${order}`;
  return {
    id,
    title: fact('Head', `${id}-t`),
    employer: fact(`Company ${order}`, `${id}-e`),
    location: null,
    startDate: fact(`${2024 - order * 2}`, `${id}-s`),
    endDate: fact(`${2025 - order * 2}`, `${id}-f`),
    current: fact(false, `${id}-c`),
    description: null,
    bullets: bullets.map((value, index) => fact(value, `${id}-${index}`)),
  };
}

/** Одни результаты: лист полон, и строка без цифры уходит первой. */
function profile(proof: string | null, about = ''): ResumeDocument {
  const experience = Array.from({ length: 7 }, (_, order) => {
    const strong = Array.from({ length: 6 }, (_item, index) => result(order * 6 + index));
    return place(order, order === 2 && proof ? [strong[0]!, proof, ...strong.slice(1)] : strong);
  });
  return {
    kind: 'master',
    targetRole: 'VP of Engineering',
    contact: {
      fullName: 'Мария Пример',
      email: 'a@b.example',
      phone: null,
      location: null,
      links: [],
    },
    about,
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
  };
}

const need = (quote: string, hard = true) =>
  ({
    requirements: [{ id: 'r1', text: '3+ years of managing managers', importance: 'high', hard }],
    result: {
      assessments: [
        { requirementId: 'r1', status: 'matched', evidence: [{ factId: 'other', quote }] },
      ],
    },
  }) as unknown as Pick<VacancyFitView, 'requirements' | 'result'>;

const fit = (document: ResumeDocument, view: Parameters<typeof relevanceOf>[0]) =>
  fitVacancyResume(
    buildTargetedResumeSlice(document, { title: 'VP', requirements: [] }),
    relevanceOf(view, []),
  );
const lines = ({ document }: ReturnType<typeof fit>) =>
  document.experience.flatMap(({ bullets }) => bullets.map(({ value }) => value));

describe('B964: обязательное требование видно в резюме', () => {
  it('не закрыто ни одним пунктом: подтверждающая строка возвращается, результаты остаются', async () => {
    const without = fit(profile(PROOF), null);
    const shown = fit(profile(PROOF), need(PROOF));
    expect(lines(without)).not.toContain(PROOF);
    expect(lines(shown)).toContain(PROOF);
    expect(lines(shown).filter(isResult)).toEqual(lines(without).filter(isResult));
    // Порядок пунктов задаёт версия под вакансию до отбора.
    const slice = buildTargetedResumeSlice(profile(PROOF), { title: 'VP', requirements: [] });
    const own = slice.document.experience[2]!.bullets.map(({ value }) => value);
    const placed = shown.document.experience[2]!.bullets.map(({ value }) => value);
    expect(placed).toEqual(own.filter((value) => placed.includes(value)));
    expect(shown.trimmed.map(({ label }) => label)).not.toContain(PROOF);
    for (const template of ['strict', 'modern'] as const) {
      for (const paper of ['a4', 'letter'] as const) {
        const sheet = { ...sheetFromDocument(shown.document), paper };
        expect(countPdfPages(await renderResumePdf(sheet, template))).toBeLessThanOrEqual(2);
      }
    }
  });

  it('уже закрыто видимым пунктом: ничего не добавляется', () => {
    const view = need(PROOF);
    const [assessment] = view.result!.assessments;
    const evidence = [...assessment!.evidence, { factId: 'other', quote: result(0) }];
    const covered = {
      ...view,
      result: { ...view.result!, assessments: [{ ...assessment!, evidence }] },
    };
    expect(lines(fit(profile(PROOF), covered))).not.toContain(PROOF);
  });

  it('строки в профиле нет: резюме прежнее', () => {
    expect(fit(profile(null), need(PROOF)).document).toEqual(fit(profile(null), null).document);
  });

  it('строка не помещается на две страницы: резюме прежнее', () => {
    const shown = fit(profile(LONG_PROOF), need(LONG_PROOF));
    expect(lines(shown)).not.toContain(LONG_PROOF);
    expect(shown.pages).toBe(2);
  });

  it('необязательное требование строку не добавляет', () => {
    expect(lines(fit(profile(PROOF), need(PROOF, false)))).not.toContain(PROOF);
  });
});
