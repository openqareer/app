import { describe, expect, it } from 'vitest';
import type { ResumeComposition } from '../../shared/resumeVacancyEdits';
import {
  composedResume,
  compositionState,
  decideComposition,
  withProjectNames,
} from './resumeComposition';
import { RESUME_TEMPLATES } from '../../shared/resumeBuilder/model';
import { sheetFromDocument } from '../../shared/resumeBuilder/documentSheet';
import { countPdfPages, renderResumePdf } from '../resumeBuilder/resumePdf';
import { fitVacancyResume, fitsSheet } from './resumeSheetVolume';
import { buildTargetedResumeSlice } from './resumeStudioTargeted';
import type { ResumeAssertion, ResumeDocument, ResumeExperience } from './resumeStudioTypes';

const fact = <T extends string | boolean>(value: T, memoryId: string): ResumeAssertion<T> => ({
  value,
  memoryId,
  sourceMessageIds: ['m'],
  reviewFlags: [],
});
const line = (id: string, index: number) =>
  `Kept internal routines of the ${id} unit in order and prepared paperwork for the regional office, item ${index}.`;

function place(id: string, year: number, bullets: number): ResumeExperience {
  return {
    id,
    title: fact('Head', `${id}-t`),
    employer: fact(
      id === 'p1' ? 'Корпоративный университет Сбербанка' : `Company ${id}`,
      `${id}-e`,
    ),
    location: null,
    startDate: fact(`${year}`, `${id}-s`),
    endDate: fact(`${year + 2}`, `${id}-f`),
    current: fact(false, `${id}-c`),
    bullets: Array.from({ length: bullets }, (_, index) => fact(line(id, index), `${id}-${index}`)),
  };
}

function profile(bullets = 12): ResumeDocument {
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
    about: 'Leads operations.',
    experience: [2024, 2021, 2018, 2015].map((year, index) => place(`p${index}`, year, bullets)),
    skills: Array.from({ length: 20 }, (_, index) => ({ id: `s${index}`, name: `Skill ${index}` })),
    projects: [
      {
        id: 'campus',
        name: fact('Campus launch', 'campus-m'),
        description: fact('Opened a campus.', 'campus-m'),
        employer: fact('Corporate University of a Top Bank', 'campus-m'),
        startDate: fact('2021', 'campus-m'),
        endDate: fact('2022', 'campus-m'),
        current: null,
        url: null,
        skills: [],
      },
    ],
    education: [],
    courses: [],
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

const relevance = { requirements: [], evidence: [], mustHaves: [] };
const sliceOf = (document: ResumeDocument) =>
  buildTargetedResumeSlice(document, { title: 'CIO', requirements: ['Skill 3'] });
const NOW = new Date('2026-12-27T00:00:00Z');

function start(document = profile()) {
  const slice = sliceOf(document);
  const shown = fitVacancyResume(slice, relevance, NOW).document;
  const state = compositionState(slice.document, shown, 'en', undefined);
  return { slice, shown, state };
}

type Step = readonly ['remove' | 'return', string];
function decide(source: ReturnType<typeof start>, steps: readonly Step[]): ResumeComposition {
  return steps.reduce<ResumeComposition | undefined>((current, [action, id]) => {
    const shown = current
      ? composedResume(source.slice, current, relevance).document
      : source.shown;
    const next = decideComposition(
      source.slice.document,
      shown,
      current,
      { action, id },
      relevance,
    );
    if (typeof next === 'string') throw new Error(next);
    return next;
  }, undefined)!;
}
const texts = (document: ResumeDocument) => [
  ...document.experience.flatMap(({ bullets }) => bullets.map(({ value }) => value)),
  ...(document.skills ?? []).map(({ name }) => name),
];
/** Отбор уже уступил место: в «Не вошло» есть и строки опыта, и навыки. */
const LONG = 40;
const leftBullet = (source: ReturnType<typeof start>, placeId: string) =>
  source.state.left.find((item) => item.place?.id === placeId)!;

describe('состав резюме под вакансию', () => {
  it('«Убрать» снимает одну строку, остальной лист тот же', () => {
    const source = start();
    const target = source.state.included.find(({ section }) => section === 'experience')!;
    const next = composedResume(source.slice, decide(source, [['remove', target.id]]), relevance);
    expect(texts(next.document)).toEqual(
      texts(source.shown).filter((text) => text !== target.text),
    );
  });

  it('замена строки и навыка собирает ровно выбранный текст в порядке профиля', () => {
    const source = start(profile(LONG));
    const out = source.state.included.find((item) => item.place?.id === 'p0')!;
    const back = leftBullet(source, 'p0');
    const skillOut = source.state.included.find(({ section }) => section === 'skills')!;
    const skillBack = source.state.left.find(({ section }) => section === 'skills')!;
    const composition = decide(source, [
      ['remove', out.id],
      ['return', back.id],
      ['remove', skillOut.id],
      ['return', skillBack.id],
    ]);
    const { document, pages } = composedResume(source.slice, composition, relevance);
    const wanted = new Set([...texts(source.shown), back.text, skillBack.text]);
    [out.text, skillOut.text].forEach((text) => wanted.delete(text));
    expect(texts(document)).toEqual(
      texts(source.slice.document).filter((text) => wanted.has(text)),
    );
    expect(pages).toBeLessThanOrEqual(2);
  });

  it('не хватило места: ушедшее видно и возвращается, закреплённое остаётся', () => {
    const source = start(profile(LONG));
    const back = source.state.left.filter((item) => item.place).slice(0, 6);
    const composition = decide(
      source,
      back.map(({ id }) => ['return', id] as const),
    );
    const { document } = composedResume(source.slice, composition, relevance);
    expect(fitsSheet(document)).toBe(true);
    expect(texts(document)).toEqual(expect.arrayContaining(back.map(({ text }) => text)));
    const state = compositionState(source.slice.document, document, 'en', composition);
    const gone = state.left.filter(({ displaced }) => displaced);
    expect(gone.length).toBeGreaterThan(0);
    expect(
      gone.every(({ text }) => texts(source.shown).includes(text) || text === 'Campus launch'),
    ).toBe(true);
  });

  it('уступить нечему — отказ до сохранения', () => {
    const source = start();
    let current: ResumeComposition | undefined;
    let answer: ReturnType<typeof decideComposition> | undefined;
    for (const { id, section } of [...source.state.included, ...source.state.left]) {
      if (section !== 'experience') continue;
      const shown = current
        ? composedResume(source.slice, current, relevance).document
        : source.shown;
      answer = decideComposition(
        source.slice.document,
        shown,
        current,
        { action: 'return', id },
        relevance,
      );
      if (typeof answer === 'string') break;
      current = answer;
    }
    expect(answer).toBe('full');
    expect(fitsSheet(composedResume(source.slice, current!, relevance).document)).toBe(true);
  });

  it('правка профиля: строка узнаётся по тексту, удалённая уходит, новая ждёт в «Не вошло»', () => {
    const source = start(profile(3));
    const [first, second] = source.slice.document.experience[0]!.bullets;
    const composition = decide(source, [['remove', 'skills:s1']]);
    const changed = profile(3);
    const [place0, ...rest] = changed.experience;
    const edited = {
      ...changed,
      experience: [
        {
          ...place0!,
          bullets: [{ ...first!, memoryId: 'reimported' }, fact('Fresh line.', 'fresh')],
        },
        ...rest,
      ],
    };
    const slice = sliceOf(edited);
    const { document } = composedResume(slice, composition, relevance);
    expect(texts(document)).toContain(first!.value);
    expect(texts(document)).not.toContain(second!.value);
    const { left } = compositionState(slice.document, document, 'en', composition);
    expect(left.map(({ text }) => text)).toEqual(['Fresh line.', 'Skill 1']);
  });

  it('строки нет в профиле — решение не принимается', () => {
    const { slice, shown } = start();
    expect(
      decideComposition(
        slice.document,
        shown,
        undefined,
        { action: 'return', id: 'skills:none' },
        relevance,
      ),
    ).toBe('stale');
  });

  it('название места проекта: оба варианта как есть, выбор меняет только его', () => {
    const document = profile(2);
    const place = 'Corporate University of Sberbank (SberUniversity)';
    const [project] = document.projects!;
    const built = { ...document, projects: [{ ...project!, employer: fact(place, 'campus-m') }] };
    const names = (choice?: 'profile') =>
      compositionState(
        document,
        choice ? document : built,
        'en',
        undefined,
        choice ? { campus: choice } : {},
      ).included.find(({ section }) => section === 'projects')?.names;
    expect(names()).toEqual({ profile: project!.employer!.value, place, chosen: 'place' });
    expect(names('profile')).toMatchObject({ chosen: 'profile' });
    expect(withProjectNames(built, document)).toBe(built);
    expect(withProjectNames(built, document, { campus: 'profile' })).toEqual(document);
  });

  it('заполненный кандидатом лист остаётся на двух страницах в каждом шаблоне', async () => {
    const source = start(profile(LONG));
    const full = source.state.left.reduce<ResumeComposition | undefined>((current, { id }) => {
      const shown = current
        ? composedResume(source.slice, current, relevance).document
        : source.shown;
      const step = { action: 'return', id } as const;
      const next = decideComposition(source.slice.document, shown, current, step, relevance);
      return typeof next === 'string' ? current : next;
    }, undefined)!;
    const sheet = sheetFromDocument(composedResume(source.slice, full, relevance).document);
    const files = await Promise.all(RESUME_TEMPLATES.map((name) => renderResumePdf(sheet, name)));
    const pages = files.map(countPdfPages);
    expect(pages[0]).toBe(2);
    expect(Math.max(...pages)).toBe(2);
  });

  it('убранную строку не возвращает такая же строка другого места, которое удалили из профиля', () => {
    const base = profile(3);
    const twin = 'Launched the shared service.';
    const experience = base.experience.map((item, index) =>
      index < 2 ? { ...item, bullets: [...item.bullets, fact(twin, `${item.id}-twin`)] } : item,
    );
    const source = start({ ...base, experience });
    const composition = decide(source, [['remove', 'bullet:p1:p1-twin']]);
    const slice = sliceOf({ ...base, experience: experience.slice(1) });
    expect(texts(composedResume(slice, composition, relevance).document)).not.toContain(twin);
  });

  it('порядок сертификатов показанного листа после первого решения прежний', () => {
    const certifications = [
      { id: 'c1', name: 'Company quality award', issuedAt: '2024' },
      { id: 'c2', name: 'ITIL 4 Foundation', issuedAt: '2020' },
    ];
    const source = start({ ...profile(3), certifications } as ResumeDocument);
    const names = ({ certifications: items }: ResumeDocument) => items?.map(({ id }) => id);
    expect(names(source.shown)).toEqual(['c2', 'c1']);
    const composition = decide(source, [['remove', 'skills:s1']]);
    expect(names(composedResume(source.slice, composition, relevance).document)).toEqual([
      'c2',
      'c1',
    ]);
  });
});
