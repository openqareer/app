import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as SheetVolume from '../domain/resumeSheetVolume';
import type * as Decisions from '../domain/resumeDecisions';
import type * as VacancyEdits from '../domain/resumeVacancyEdits';
import type * as RealSheet from '../resumeBuilder/resumeSheetFit';
import type * as DraftMemo from './builtDraftMemo';
import type { ResumeEditsState } from '../../shared/resumeVacancyEdits';
import { seedResume, setup } from '../testHelpers/letterApprovalHarness';

type Release = 'recent' | 'results' | null;
const release = vi.hoisted((): { was: Release; tight: boolean } => ({ was: null, tight: false }));
/**
 * `was` — прежний выпуск: `recent` до B964, `results` до предела по настоящей раскладке.
 * `tight` — новая раскладка вмещает меньше, чем прежняя оценка.
 */
vi.mock('../resumeBuilder/resumeSheetFit', async (original) => {
  const real = await original<typeof RealSheet>();
  const { fitsSheet } = await import('../domain/resumeSheetVolume');
  const few: typeof fitsSheet = ({ experience }) =>
    experience.flatMap(({ bullets }) => bullets).length <= 10;
  const sheetFit: typeof real.sheetFit = (...args) => {
    if (release.was) return { densest: fitsSheet, all: fitsSheet };
    return release.tight ? { densest: few, all: few } : real.sheetFit(...args);
  };
  return { ...real, sheetFit };
});
/** Новый выпуск — новый процесс: прежних сборок он не помнит (B989). */
vi.mock('./builtDraftMemo', async (original) => {
  const real = await original<typeof DraftMemo>();
  return { ...real, builtDraftKey: (inputs: readonly unknown[]) => real.builtDraftKey([...inputs, release]) };
});
vi.mock('../domain/resumeSheetVolume', async (original) => {
  const real = await original<typeof SheetVolume>();
  const rules = { recent: real.RECENT_FIRST, results: real.KEEP_RESULTS };
  const fitVacancyResume: typeof real.fitVacancyResume = (slice, relevance, now, rule, fits) =>
    rule || !release.was
      ? real.fitVacancyResume(slice, relevance, now, rule, fits)
      : real.fitVacancyResume(slice, relevance, now, rules[release.was]);
  return { ...real, fitVacancyResume };
});
/** До B990 версия не помнила решений, а пункты поднимались только по словам карточки. */
vi.mock('../domain/resumeDecisions', async (original) => {
  const real = await original<typeof Decisions>();
  const decisionsMark: typeof real.decisionsMark = (choices) =>
    release.was ? '' : real.decisionsMark(choices);
  return { ...real, decisionsMark };
});
vi.mock('../domain/resumeVacancyEdits', async (original) => {
  const real = await original<typeof VacancyEdits>();
  const provenLifting: typeof real.provenLifting = (slice, ...rest) =>
    release.was ? real.cardLifting(slice) : real.provenLifting(slice, ...rest);
  return { ...real, provenLifting };
});

const LINES = [0, 0, 0, 6, 6, 6, 6].flatMap((strong, place) =>
  Array.from({ length: 6 }, (_, index) =>
    index < strong
      ? `Сократила время поставки на ${20 + place * 5 + index}% во всей сервисной организации, перестроив планирование, поддержку и выпуск вместе с руководителями направлений, партнёрами и подрядчиками во всех регионах присутствия компании ${place}-${index}`
      : `Вела регулярное планирование с руководителями направлений, описала процессы платформы на Kubernetes и поддерживала документацию для партнёров и внутренних пользователей ${place}-${index}`,
  ),
);

const ENGLISH = LINES.map((line, index) =>
  line.startsWith('Сократила')
    ? `Reduced delivery time by ${20 + index}% across the whole service organization by rebuilding planning, support and releases together with department heads, partners and contractors in every region ${index}`
    : `Ran regular planning with department heads, described Kubernetes platform processes and maintained documentation for partners and internal users ${index}`,
);

const EDITS = '/api/v1/candidate/vacancies/cluster-99/resume-edits';

async function profile(lines = LINES, about = 'Строю платформы и развиваю команды. ') {
  const h = await setup();
  seedResume(h.candidates, h.candidateId, 'Head of Platform', lines);
  const { draft } = h.candidates.getSnapshot(h.candidateId).resume!;
  const [first] = draft.experience;
  // Строки без результатов отвечают вакансии: на настоящем листе под них остаётся место, по оценке строк — нет.
  // Три последних места без результатов, у четырёх прежних с результатами все пункты: на два листа они не входят.
  const experience = Array.from({ length: 7 }, (_, order) => ({
    ...first!,
    id: `exp-${order}`,
    employer: `Компания ${order}`,
    current: order === 0,
    startDate: `${2024 - order * 2}-01`,
    ...(order > 0 ? { endDate: `${2025 - order * 2}-12` } : {}),
    bulletMemoryIds: first!.bulletMemoryIds.slice(order * 6, order * 6 + 6),
  }));
  const save = (about: string) => {
    const { draft: current } = h.candidates.getSnapshot(h.candidateId).resume!;
    const candidate = { ...current.candidate, about };
    h.candidates.saveResumeDraft(h.candidateId, { ...current, candidate, experience }, []);
  };
  save(about.repeat(12));
  /** Проект того же места работы, названного в профиле двумя способами. */
  const addProject = () => {
    const { draft: current } = h.candidates.getSnapshot(h.candidateId).resume!;
    const places = current.experience.map((place) =>
      place.id === 'exp-1' ? { ...place, employer: 'Корпоративный университет Сбербанка' } : place,
    );
    const project = {
      id: 'project-1',
      evidenceMemoryId: first!.bulletMemoryIds[0]!,
      name: 'Campus launch',
      description: 'Accepted and launched a new campus with a Kubernetes platform.',
      employer: 'Corporate University North',
      startDate: '2022-02',
      endDate: '2022-10',
      skills: [],
    };
    const next = { ...current, experience: places, projects: [project] };
    h.candidates.saveResumeDraft(h.candidateId, next, []);
  };
  const built = async () => (await h.prepareResume()).json().data.versionId as string;
  const state = async () => (await h.call('GET', EDITS)).json().data as ResumeEditsState;
  const decide = async (decision: Record<string, string>) =>
    expect((await h.call('PUT', EDITS, decision)).statusCode).toBe(200);
  const remove = async (order: number) => {
    const { included } = (await state()).composition!;
    const { id } = included.filter(({ section }) => section === 'experience').at(order)!;
    await decide({ action: 'remove', id });
    return { id, before: included.map((item) => item.id) };
  };
  return { ...h, save, addProject, built, state, decide, remove };
}

describe('B964: новый отбор и уже одобренные резюме', () => {
  beforeEach(() => {
    release.was = null;
    release.tight = false;
  });

  it.each(['recent', 'results'] as const)(
    'одобренное до выпуска остаётся тем же и не просит нового одобрения: %s',
    async (was) => {
      const h = await profile();
      release.was = was;
      const { resume } = (await h.approve()).json().data;
      release.was = null;
      const approved = () => h.candidates.getResumeVersion(h.candidateId, resume.versionId);
      const before = approved();
      expect(before?.status).toBe('approved');
      expect(await h.built()).toBe(resume.versionId);
      // Одобренная версия не пересобирается и не укорачивается.
      expect(approved()).toEqual(before);
      expect((await h.readApproval()).json().data.approval.resumeOutdated).toBeUndefined();
      h.save('Теперь веду всю разработку. '.repeat(12));
      expect(await h.built()).not.toBe(resume.versionId);
    },
  );

  it.each(['recent', 'results'] as const)(
    'неодобренное собирается уже по новому отбору: %s',
    async (was) => {
      const h = await profile();
      release.was = was;
      const before = await h.built();
      release.was = null;
      expect(await h.built()).not.toBe(before);
    },
  );

  it('«Убрать» на листе по настоящей раскладке снимает только эту строку', async () => {
    const h = await profile();
    const { id, before } = await h.remove(0);
    const { included } = (await h.state()).composition!;
    expect(included.map((item) => item.id)).toEqual(before.filter((item) => item !== id));
  });

  it('состав и название проекта, выбранные и одобренные до выпуска, остаются прежними', async () => {
    const h = await profile(ENGLISH, 'I build platforms and grow teams. ');
    h.addProject();
    await h.decide({ action: 'lang', lang: 'en' });
    release.was = 'results';
    const { id: removed } = await h.remove(0);
    await h.remove(0);
    const returned = (await h.state()).composition!.left.find(
      ({ id, section }) => section === 'experience' && id !== removed,
    )!;
    await h.decide({ action: 'return', id: returned.id });
    const project = (await h.state()).composition!.included.find(({ names }) => names)!;
    const other = project.names!.chosen === 'place' ? 'profile' : 'place';
    await h.decide({ action: 'projectName', id: project.id, name: other });
    const shown = await h.built();
    const { resume } = (await h.approve({ shownResumeVersionId: shown })).json().data;
    expect(resume.versionId).toBe(shown);
    const approved = () => h.candidates.getResumeVersion(h.candidateId, shown);
    const before = approved();
    const composition = (await h.state()).composition!;
    expect(before?.status).toBe('approved');
    expect(composition.included.map(({ id }) => id)).toContain(returned.id);
    expect(composition.included.find(({ id }) => id === project.id)?.names?.chosen).toBe(other);

    release.was = null;
    release.tight = true;
    expect(await h.built()).toBe(shown);
    expect(approved()).toEqual(before);
    expect((await h.state()).composition).toEqual(composition);
    expect((await h.readApproval()).json().data.approval).toMatchObject({
      resume: { versionId: shown },
    });
    expect((await h.readApproval()).json().data.approval.resumeOutdated).toBeUndefined();
  });
});
