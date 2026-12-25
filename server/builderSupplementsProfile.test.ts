import { describe, expect, it } from 'vitest';
import type { BuilderResume } from '../shared/resumeBuilder/model';
import { editPlace, LINE, older, place, setup } from './testHelpers/importEdits';

type Setup = Awaited<ReturnType<typeof setup>>;

const JOB = {
  company: place.employer,
  city: '',
  role: place.title,
  start: '03.2021',
  end: '',
  current: true,
  bullets: ['Opened the second engineering hub.'],
};
const RESUME: BuilderResume = {
  fullName: 'Jordan Rivers',
  title: 'VP of Technology',
  city: '',
  phone: '',
  email: 'jordan@example.com',
  results: ['Cut the release cycle from ten weeks to two.'],
  jobs: [JOB],
  education: [],
  skills: 'Docker, Terraform',
  lang: 'en',
};
const SOURCE = {
  courses: [{ name: 'Synthetic Course' }],
  certifications: [{ name: 'Synthetic Certificate' }],
  tests: [{ name: 'Synthetic Test' }],
  recommendations: [{ recommender: 'Robin Vale', position: 'CTO', text: 'Delivered every release on time.' }],
  education: [{ institution: 'Synthetic University', qualification: 'MSc', endDate: '2012' }],
  languages: [{ name: 'English', cefr: 'B2' }, { name: 'German', cefr: 'A2' }],
};

const names = (list: readonly { readonly name?: string }[] | undefined) => (list ?? []).map((item) => item.name);
const places = (t: Setup) => t.draft().experience.map((item) => `${item.title} · ${item.employer} · ${item.startDate}`);
const job = (over: Partial<typeof JOB>): BuilderResume => ({ ...RESUME, jobs: [{ ...JOB, ...over }] });
const removals = (t: Setup) =>
  t.store.profileChangeLog.list(t.id, 0, 100, 'candidate').entries.filter((entry) => entry.previous && !entry.applied);

async function filled(over: object = {}) {
  const t = await setup();
  await t.linkedin({ ...SOURCE, ...over });
  return t;
}

describe('B958: конструктор дополняет профиль и ничего из него не убирает', () => {
  it('всё, чего в резюме нет, остаётся; новое добавляется; в «Истории» удалений нет', async () => {
    const t = await filled();
    const before = t.draft();
    await t.builder(RESUME);
    const after = t.draft();

    for (const section of ['courses', 'certifications', 'tests', 'recommendations', 'projects', 'education', 'languages'] as const) {
      expect(before[section]!.length, section).toBeGreaterThan(0);
      expect(after[section], section).toEqual(before[section]);
    }
    expect(places(t)).toEqual(before.experience.map((item) => `${item.title} · ${item.employer} · ${item.startDate}`));
    expect(names(after.skills)).toEqual(['Docker', 'Kafka', 'Terraform']);
    expect(after.candidate.about).toContain('About text from LinkedIn.');
    expect(after.candidate.about).toContain('Cut the release cycle');
    expect(after.candidate.contact?.email).toBe('jordan@example.com');
    expect(t.lines(place.employer)).toEqual(expect.arrayContaining([LINE, 'Opened the second engineering hub.']));
    expect(removals(t)).toEqual([]);
  });

  it.each([
    ['должность', { role: 'CTO' }, ['CTO', place.employer, '2021-03']],
    ['компания', { company: 'Fabrikam Systems' }, [place.title, 'Fabrikam Systems', '2021-03']],
    ['начало', { start: '05.2021' }, [place.title, place.employer, '2021-05']],
  ])('исправлено одно поле (%s): та же запись, двойника нет, пункты на месте', async (_name, over, expected) => {
    const t = await filled();
    const old = t.draft().experience.find((item) => item.employer === place.employer)!;
    await t.builder(job(over));

    expect(t.draft().experience).toHaveLength(2);
    const now = t.draft().experience.find((item) => item.id === old.id)!;
    expect([now.title, now.employer, now.startDate]).toEqual(expected);
    expect(now.bulletMemoryIds).toEqual(expect.arrayContaining([...old.bulletMemoryIds]));
    const said = t.facts().filter((fact) => fact.includes('Northwind Labs (') || fact.includes('Fabrikam Systems ('));
    expect(said).toHaveLength(1);
    expect(expected.every((value) => said[0]!.includes(value))).toBe(true);
  });

  it('уровень языка и год учёбы обновляются в тех же записях', async () => {
    const t = await filled();
    await t.builder({
      ...RESUME,
      languages: 'English — C1',
      education: [{ school: 'Synthetic University', degree: 'MSc', year: '2013' }],
    });

    expect(t.draft().languages.map((item) => [item.name, item.cefr])).toEqual([['English', 'C1'], ['German', 'A2']]);
    expect(t.draft().education.map((item) => [item.qualification, item.endDate])).toEqual([['MSc', '2013']]);
  });

  it('пустые поля конструктора ничего не стирают, год точную дату не огрубляет', async () => {
    const t = await filled();
    await t.edit(editPlace('Contoso', { location: 'Porto' }));
    await t.builder(job({ company: older.employer, role: '', start: '2016', end: '', current: false, bullets: [] }));

    expect(t.draft().experience.find((item) => item.employer === 'Contoso')).toMatchObject({
      title: older.title, location: 'Porto', startDate: older.startDate, endDate: older.endDate, current: false,
    });
  });

  it('второй заход в ту же компанию — новое место, прежний период на месте', async () => {
    const t = await filled();
    await t.builder(job({ company: older.employer, role: older.title, start: '02.2023' }));
    expect(places(t)).toHaveLength(3);
    expect(t.draft().experience.find((item) => item.startDate === older.startDate)).toMatchObject({ endDate: older.endDate, current: false });
  });

  it('похожие названия компаний и навыков — разные записи', async () => {
    const t = await filled({ experience: [{ ...place, employer: 'Contoso Cloud' }, older], skills: ['Visual C++'] });
    await t.builder({ ...job({ company: 'Contoso', role: place.title, start: '05.2022' }), skills: 'Visual C#' });
    expect(t.draft().experience.map((item) => item.employer).sort()).toEqual(['Contoso', 'Contoso', 'Contoso Cloud']);
    expect(names(t.draft().skills)).toEqual(['Visual C++', 'Visual C#']);
  });

  it('прежние факты загруженного файла и дописанное «О себе» остаются в памяти', async () => {
    const t = await filled();
    await t.builder(RESUME);
    await t.builder({ ...RESUME, title: '', results: ['Hired forty engineers in a year.'] });
    const { about } = t.draft().candidate;

    expect(about).toContain('Cut the release cycle');
    expect(about).toContain('Hired forty engineers');
    expect(t.facts().some((fact) => fact.includes('Cut the release cycle') && fact.includes('Hired forty'))).toBe(true);
    const ids = new Set(t.store.getSnapshot(t.id).memory.map((fact) => fact.id));
    const used = t.draft().experience.flatMap((item) => [item.chronologyMemoryId, ...item.bulletMemoryIds]);
    expect([...used, t.draft().candidate.aboutMemoryId!].filter((id) => !ids.has(id))).toEqual([]);
  });

  it('подходят два места: ни одно не меняется, добавляется новое, повтор третьего не даёт', async () => {
    const twice = { ...older, startDate: '2010-01', endDate: '2012-01' };
    const t = await filled({ experience: [place, older, twice] });
    const resume = job({ company: older.employer, role: older.title, start: '01.2011', end: '01.2017', current: false });
    await t.builder(resume);
    expect(places(t)).toHaveLength(4);
    expect(places(t)).toEqual(expect.arrayContaining([older, twice].map((item) => `${item.title} · ${item.employer} · ${item.startDate}`)));
    await t.builder(resume);
    expect(places(t)).toHaveLength(4);
  });

  it('два полностью одинаковых места: обновляется первое по порядку профиля, второе не меняется', async () => {
    const t = await filled();
    const [first] = t.draft().experience;
    t.settle((current) => ({ ...current, experience: [first!, { ...first!, id: 'twin' }, ...current.experience.slice(1)] }));
    await t.builder(job({ city: 'Lisbon' }));
    const [updated, twin] = t.draft().experience;

    expect(t.draft().experience).toHaveLength(3);
    expect([updated!.id, updated!.location]).toEqual([first!.id, 'Lisbon']);
    expect(updated!.bulletMemoryIds.length).toBeGreaterThan(first!.bulletMemoryIds.length);
    expect(twin).toEqual({ ...first!, id: 'twin' });
  });

  it('второе такое же сохранение ничего не меняет', async () => {
    const t = await filled();
    await t.builder(job({ role: 'CTO' }));
    const [draft, facts] = [t.draft(), [...t.facts()].sort()];
    await t.builder(job({ role: 'CTO' }));

    expect(t.draft()).toEqual(draft);
    expect([...t.facts()].sort()).toEqual(facts);
  });

  it('следующий LinkedIn ничего не теряет, не удваивает и исправленное не откатывает', async () => {
    const t = await filled();
    await t.builder(job({ role: 'CTO' }));
    const before = t.draft();
    for (const headline of ['Second headline', 'Third headline']) {
      await t.linkedin({ ...SOURCE, headline });
      const after = t.draft();
      expect(places(t)).toEqual(before.experience.map((item) => `${item.title} · ${item.employer} · ${item.startDate}`));
      for (const section of ['skills', 'courses', 'certifications', 'projects', 'languages', 'tests'] as const) {
        expect(names(after[section]).sort(), section).toEqual(names(before[section]).sort());
      }
      expect(after.recommendations).toHaveLength(1);
      expect(after.education).toHaveLength(1);
    }
  });
});
