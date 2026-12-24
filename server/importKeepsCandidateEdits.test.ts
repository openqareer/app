import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import type { SessionAuth } from './auth/authService';
import type { ServerConfig } from './config';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { PackageContent } from './domain/profilePackage';
import type { ResumeDraft } from './domain/resumeDraft';
import { revertProfileChange } from './orchestration/profileHistory';
import type { CoachProvider } from './providers/coachProvider';

const config: ServerConfig = {
  host: '127.0.0.1',
  port: 3210,
  previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
  dataEncryptionKey: Buffer.alloc(32, 5),
  databasePath: ':memory:',
  model: 'gpt-5.6-sol',
  staticRoot: '/tmp/not-used',
  release: 'test-release',
  logLevel: 'fatal',
  secureCookies: false,
  allowedOrigins: ['http://localhost:3000'],
  seedAccounts: [],
};
const noSessions: SessionAuth = {
  async register() {
    throw new Error('registration unavailable in this test double');
  },
  async login() {
    return null;
  },
  async eraseCandidateAccount(_candidateId: string, purge: () => unknown) {
    purge();
  },
  async isUsernameTaken() {
    return false;
  },
  async authenticate() {
    return null;
  },
  async logout() {},
};
const unusedProvider: CoachProvider = {
  async createTurn() {
    throw new Error('importing a resume must not start a coach turn');
  },
};

const LINE = 'Leads the platform organisation.';
const EXTRA = 'Runs the on-call rota for six services.';
const NEW_LINE = 'Opened an engineering hub in Lisbon.';
const place = {
  title: 'VP of Technology',
  employer: 'Northwind Labs',
  startDate: '2021-03',
  current: true,
  responsibilities: [LINE, EXTRA],
  achievements: [] as string[],
};
const older = {
  title: 'Engineering Manager',
  employer: 'Contoso',
  startDate: '2016-01',
  endDate: '2021-02',
  current: false,
  responsibilities: ['Managed two delivery teams.'],
  achievements: [] as string[],
};
const project = { name: 'Atlas', description: 'Moved billing to the cloud.' };
const profile = {
  fullName: 'Jordan Rivers',
  headline: 'VP of Technology',
  about: 'About text from LinkedIn.',
  contact: { links: [] },
  experience: [place, older],
  projects: [project],
  skills: ['Docker', 'Kafka'],
  education: [],
  courses: [],
  tests: [],
  recommendations: [],
  languages: [],
};

const apps: Awaited<ReturnType<typeof buildApp>>[] = [];
const stores: SqliteCandidateStore[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
  stores.splice(0).forEach((store) => store.close());
});

async function setup() {
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const app = await buildApp({
    config,
    coachProvider: unusedProvider,
    candidateStore: store,
    authService: noSessions,
    serveStatic: false,
  });
  apps.push(app);
  stores.push(store);
  const send = async (method: 'POST' | 'PUT', url: string, payload: object) => {
    const response = await app.inject({
      method,
      url,
      headers: { authorization: `Bearer ${candidate.accessToken}` },
      payload,
    });
    expect(response.statusCode, response.body).toBe(200);
  };
  const snapshot = () => store.getSnapshot(candidate.id);
  const draft = () => snapshot().resume!.draft;
  const linkedin = (overrides: object = {}, importMode?: 'replace_profile') =>
    send('POST', '/api/v1/candidate/resume/import/structured', {
      schemaVersion: 2,
      source: 'linkedin',
      extractorVersion: 'li-sdui-1',
      ...(importMode ? { importMode } : {}),
      sourceReceipt: {
        platform: 'linkedin',
        accessMode: 'native_session_snapshot',
        sourceUrl: 'https://www.linkedin.com/in/synthetic-candidate-949/',
        capturedAt: '2026-09-23T12:00:00.000Z',
      },
      profile: { ...profile, ...overrides },
    });
  const hh = (text: string) =>
    send('POST', '/api/v1/candidate/resume/import', {
      text,
      source: 'hh',
      sourceReceipt: {
        platform: 'hh',
        accessMode: 'native_session_snapshot',
        sourceUrl: 'https://hh.ru/resume/synthetic949',
        capturedAt: '2026-09-23T12:00:00.000Z',
      },
    });
  const file = (text: string) =>
    send('POST', '/api/v1/candidate/resume/import', { text, source: 'pdf', fileName: 'resume.pdf' });
  const edit = (change: (current: ResumeDraft) => ResumeDraft) =>
    send('PUT', '/api/v1/candidate/resume', change(draft()));
  const facts = () => snapshot().memory.map((fact) => fact.statement);
  const lines = (employer: string) => {
    const byId = new Map(snapshot().memory.map((fact) => [fact.id, fact.statement]));
    const found = draft().experience.find((entry) => entry.employer === employer);
    return found?.bulletMemoryIds.map((id) => byId.get(id) ?? `?${id}`);
  };
  const factId = (statement: string) =>
    snapshot().memory.find((fact) => fact.statement === statement)!.id;
  const change = (statement: string, next: { action: 'delete' } | { action: 'correct'; statement: string }) =>
    store.changeMemory(candidate.id, factId(statement), next);
  /** Черновик мимо «Истории»: так выглядят записи, вернувшиеся в профиль до неё. */
  const settle = (next: (current: ResumeDraft) => ResumeDraft) =>
    store.saveResumeDraft(candidate.id, next(draft()), snapshot().resume!.evidenceSnapshot);
  return { store, id: candidate.id, linkedin, hh, settle, file, edit, draft, facts, lines, factId, change };
}

const editPlace = (employer: string, patch: object) => (current: ResumeDraft) => ({
  ...current,
  experience: current.experience.map((entry) =>
    entry.employer === employer ? { ...entry, ...patch } : entry,
  ),
});
const CHANGED = { headline: 'SVP Technology', about: 'Newer about text from LinkedIn.' };

describe('B949: правка кандидата важнее импорта LinkedIn', () => {
  it('«О себе» и заголовок остаются за кандидатом, текст источника не возвращается фактом', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => ({
      ...current,
      candidate: { ...current.candidate, headline: 'My headline', about: 'My own words.' },
    }));
    await t.linkedin(CHANGED);

    expect(t.draft().candidate).toMatchObject({ headline: 'My headline', about: 'My own words.' });
    expect(t.facts()).not.toContain(CHANGED.about);
  });

  it('стёртое «О себе» импорт не заполняет', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => {
      const { about: _about, aboutMemoryId: _id, ...candidate } = current.candidate;
      return { ...current, candidate };
    });
    await t.linkedin(CHANGED);

    expect(t.draft().candidate.about ?? '').toBe('');
  });

  it('должность и компания остаются, новое место добавляется, строка в описанное место — нет', async () => {
    const t = await setup();
    await t.linkedin();
    const { id } = t.draft().experience[0]!;
    await t.edit(editPlace('Northwind Labs', { title: 'CTO', employer: 'Northwind Group' }));
    const next = { ...place, title: 'SVP Technology', responsibilities: [LINE, EXTRA, NEW_LINE] };
    const added = { ...older, employer: 'Fabrikam', startDate: '2012-01', endDate: '2015-12' };
    await t.linkedin({ experience: [{ ...next, title: place.title }, older, added] });

    expect(t.draft().experience.map((entry) => [entry.employer, entry.title])).toEqual([
      ['Northwind Group', 'CTO'],
      ['Contoso', 'Engineering Manager'],
      ['Fabrikam', 'Engineering Manager'],
    ]);
    expect(t.draft().experience[0]!.id).toBe(id);
    expect(t.lines('Northwind Group')).toEqual([LINE, EXTRA]);
    expect(t.facts()).not.toContain(NEW_LINE);
  });

  it('источник сменил дату, кандидат правил должность: дата новая, должность его, факт о месте верный', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit(editPlace('Northwind Labs', { title: 'CTO' }));
    await t.linkedin({ experience: [{ ...place, current: false, endDate: '2026-11' }, older] });

    const entry = t.draft().experience[0]!;
    expect(entry).toMatchObject({ title: 'CTO', endDate: '2026-11', current: false });
    const statement = t.store.getSnapshot(t.id).memory.find((fact) => fact.id === entry.chronologyMemoryId);
    expect(statement?.statement).toContain('CTO — Northwind Labs (2021-03 — 2026-11)');
  });

  it('убранная из места строка не возвращается ни вторым, ни третьим импортом', async () => {
    const t = await setup();
    await t.linkedin();
    const removed = t.factId(EXTRA);
    await t.edit((current) =>
      editPlace('Northwind Labs', {
        bulletMemoryIds: current.experience[0]!.bulletMemoryIds.filter((id) => id !== removed),
      })(current),
    );
    await t.linkedin(CHANGED);
    expect(t.lines('Northwind Labs')).toEqual([LINE]);
    await t.linkedin({ headline: 'Third headline' });
    expect(t.lines('Northwind Labs')).toEqual([LINE]);
  });

  it('удалённый факт не возвращается ни в место, ни в память; навык тоже', async () => {
    const t = await setup();
    await t.linkedin();
    t.change(EXTRA, { action: 'delete' });
    t.change('Kafka', { action: 'delete' });
    await t.linkedin(CHANGED);

    expect(t.facts()).not.toContain(EXTRA);
    expect(t.lines('Northwind Labs')).toEqual([LINE]);
    expect(t.draft().skills?.map((skill) => skill.name)).toEqual(['Docker']);
  });

  it('удалена только запись о должности: место из профиля не пропадает', async () => {
    const t = await setup();
    await t.linkedin();
    t.change('Engineering Manager — Contoso (2016-01 — 2021-02)', { action: 'delete' });
    await t.linkedin(CHANGED);

    expect(t.draft().experience.map((entry) => entry.employer)).toEqual(['Northwind Labs', 'Contoso']);
  });

  it('исправленная строка остаётся исправленной и не двоится', async () => {
    const t = await setup();
    await t.linkedin();
    t.change(EXTRA, { action: 'correct', statement: 'Runs the on-call rota for nine services.' });
    await t.linkedin(CHANGED);

    expect(t.lines('Northwind Labs')).toEqual([LINE, 'Runs the on-call rota for nine services.']);
    expect(t.facts()).not.toContain(EXTRA);
  });

  it('удалённые место и проект не возвращаются вместе со своими фактами', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => ({
      ...current,
      experience: current.experience.filter((entry) => entry.employer !== 'Contoso'),
      projects: [],
    }));
    await t.linkedin({ ...CHANGED, projects: [project, { name: 'Borealis' }] });

    expect(t.draft().experience.map((entry) => entry.employer)).toEqual(['Northwind Labs']);
    expect(t.draft().projects?.map((entry) => entry.name)).toEqual(['Borealis']);
    expect(t.facts().join('\n')).not.toContain('Contoso');
    expect(t.facts()).not.toContain('Managed two delivery teams.');
  });

  it('исправленное описание проекта остаётся', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => ({
      ...current,
      projects: current.projects!.map((entry) => ({ ...entry, description: 'My description.' })),
    }));
    await t.linkedin({ ...CHANGED, projects: [{ ...project, description: 'Source description.' }] });

    expect(t.draft().projects).toHaveLength(1);
    expect(t.draft().projects![0]!.description).toBe('My description.');
    expect(t.facts().join('\n')).not.toContain('Source description.');
  });

  it('принятый пакет консультанта держится так же, как своя правка', async () => {
    const t = await setup();
    await t.linkedin();
    const packages = t.store.profilePackages;
    const packageId = packages.start(t.id, 'm1', { messageIds: ['m1'] })!;
    const line: PackageContent['lines'][number] = {
      ...{ id: 'l1', kind: 'about', group: '', text: 'Eleven product launches.' },
      ...{ aboutMode: 'all', previous: profile.about, sourceFactIds: [] },
    };
    packages.settle(t.id, packageId, {
      status: 'proposed',
      content: { lines: [line], droppedFactIds: [], messageIds: ['m1'] },
    });
    packages.apply(t.id, packageId, { excluded: [], edits: [] });
    expect(t.draft().candidate.about).toBe(line.text);
    await t.linkedin(CHANGED);

    expect(t.draft().candidate).toMatchObject({ about: line.text, headline: profile.headline });
  });

  it('место, добавленное кандидатом, переживает импорт и стоит по дате', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => ({
      ...current,
      experience: [
        { id: 'own-1', chronologyMemoryId: 'own-1', title: 'Founder', employer: 'Own Venture', startDate: '2026-07', current: true, bulletMemoryIds: [] },
        ...current.experience,
      ],
    }));
    await t.linkedin(CHANGED);

    expect(t.draft().experience.map((entry) => entry.employer)).toEqual(['Own Venture', 'Northwind Labs', 'Contoso']);
  });

  it('нетронутая должность обновляется, заполненные заголовок и «О себе» остаются', async () => {
    const t = await setup();
    await t.linkedin();
    await t.linkedin({ ...CHANGED, experience: [{ ...place, title: 'SVP Technology' }, older] });

    expect(t.draft().candidate).toMatchObject({ headline: profile.headline, about: profile.about });
    expect(t.facts()).not.toContain(CHANGED.about);
    expect(t.facts()).not.toContain(CHANGED.headline);
    expect(t.draft().experience[0]!.title).toBe('SVP Technology');
  });

  it('«Вернуть» на правке импорта держит прежнее значение', async () => {
    const t = await setup();
    await t.linkedin();
    const renamed = [{ ...place, title: 'SVP Technology' }, older];
    await t.linkedin({ experience: renamed });
    const { entries } = t.store.profileChangeLog.list(t.id, 0, 20, 'import');
    const change = entries.find((entry) => entry.section === 'experience' && entry.previous)!;
    await revertProfileChange(t.store, t.id, change.id, async () => undefined);
    await t.linkedin({ experience: renamed, headline: 'Third headline' });

    expect(t.draft().experience[0]!.title).toBe(place.title);
  });

  it('убранная строка не возвращается, даже если источник её на время терял', async () => {
    const t = await setup();
    await t.linkedin();
    const removed = t.factId(EXTRA);
    await t.edit((current) =>
      editPlace('Northwind Labs', {
        bulletMemoryIds: current.experience[0]!.bulletMemoryIds.filter((id) => id !== removed),
      })(current),
    );
    await t.linkedin({ experience: [{ ...place, responsibilities: [LINE] }, older] });
    expect(t.facts()).not.toContain(EXTRA);
    await t.linkedin(CHANGED);

    expect(t.lines('Northwind Labs')).toEqual([LINE]);
    expect(t.facts()).not.toContain(EXTRA);
  });

  it('отменённая правка поле больше не держит', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit(editPlace('Northwind Labs', { title: 'CTO' }));
    const [entry] = t.store.profileChangeLog.list(t.id, 0, 1, 'candidate').entries;
    t.store.profileChangeLog.markReverted(t.id, entry!.id, new Date().toISOString());
    await t.linkedin({ experience: [{ ...place, title: 'SVP Technology' }, older] });

    expect(t.draft().experience[0]!.title).toBe('SVP Technology');
  });

  it('замена профиля источником тоже не трогает правленое', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit(editPlace('Northwind Labs', { title: 'CTO' }));
    await t.linkedin(CHANGED, 'replace_profile');

    expect(t.draft().experience[0]!.title).toBe('CTO');
  });
});

describe('B949: правка кандидата важнее файла резюме', () => {
  const FILE = (title: string, note = '') =>
    [
      'Смирнова Ольга',
      'Опыт работы',
      `ООО «Северная Верфь», Мурманск — ${title}`,
      'Март 2019 — настоящее время',
      'Вёл портфель из четырёх проектов модернизации.',
      'Согласовывал бюджет с дирекцией завода.',
      note,
      'Навыки',
      'Сварка, Пайка',
    ].join('\n');

  it('должность и убранная строка держатся, новая строка добавляется', async () => {
    const t = await setup();
    await t.file(FILE('Руководитель проектов'));
    const { employer } = t.draft().experience[0]!;
    const removed = t.factId('Согласовывал бюджет с дирекцией завода.');
    await t.edit((current) =>
      editPlace(employer!, {
        title: 'Директор проектов',
        bulletMemoryIds: current.experience[0]!.bulletMemoryIds.filter((id) => id !== removed),
      })(current),
    );
    await t.file(FILE('Руководитель проектов', 'Запустил учебный центр сварщиков.'));

    expect(t.draft().experience.map((entry) => entry.title)).toEqual(['Директор проектов']);
    expect(t.lines(employer!)).toEqual([
      'Вёл портфель из четырёх проектов модернизации.',
      'Запустил учебный центр сварщиков.',
    ]);
  });

  it('новый файл увёл место, следующий его вернул: правки кандидата на месте', async () => {
    const t = await setup();
    await t.file(FILE('Руководитель проектов'));
    const { employer } = t.draft().experience[0]!;
    await t.edit(editPlace(employer!, { title: 'Директор проектов' }));
    await t.file(FILE('Бухгалтер').replace('ООО «Северная Верфь»', 'АО «Полюс»').replace('2019', '2012'));
    expect(t.draft().experience.map((entry) => entry.title)).toEqual(['Бухгалтер']);
    await t.file(FILE('Руководитель проектов', 'Запустил учебный центр сварщиков.'));

    expect(t.draft().experience.map((entry) => entry.title)).toEqual(['Директор проектов']);
    expect(t.lines(employer!)).toHaveLength(3);
    await t.file(FILE('Руководитель проектов', 'Открыл второй цех.'));
    expect(t.draft().experience.map((entry) => entry.title)).toEqual(['Директор проектов']);
  });
});

describe('B949: запись, которая стоит в профиле, импорт не убирает из-за снятого факта', () => {
  const lists = {
    skills: ['Docker', 'Kafka'],
    education: [{ institution: 'Lisbon Technical University', qualification: 'MSc Physics', endDate: '2009' }],
    languages: [{ name: 'Portuguese', cefr: 'B2' }],
    projects: [project],
    certifications: [{ name: 'Cloud Architect', issuer: 'Contoso Academy' }],
    courses: [{ name: 'Systems Thinking', institution: 'Open School' }],
  };
  const FACTS = {
    skills: 'Kafka',
    education: 'Lisbon Technical University, MSc Physics, 2009',
    languages: 'Portuguese — B2',
    projects: 'Atlas — Moved billing to the cloud.',
    certifications: 'Cloud Architect — Contoso Academy',
  } as const;
  type Listed = keyof typeof FACTS;
  const SECTIONS = Object.keys(FACTS) as Listed[];
  type Named = { id: string; name?: string; institution?: string; evidenceMemoryId?: string };
  const listOf = (draft: ResumeDraft, section: Listed) => (draft[section] ?? []) as unknown as Named[];
  const names = (draft: ResumeDraft, section: Listed) =>
    listOf(draft, section).map((item) => item.name ?? item.institution);
  /** Запись стоит в профиле, а её прежний факт снят: на снятый факт запись не ссылается. */
  const standing = (section: Listed) => (current: ResumeDraft) => ({
    ...current,
    [section]: listOf(current, section).map(({ evidenceMemoryId: _gone, ...item }) =>
      section === 'education' || section === 'languages' ? { ...item, evidenceMemoryId: `earlier-${item.id}` } : item,
    ),
  });

  it.each(SECTIONS)('LinkedIn прислал её снова: %s на месте', async (section) => {
    const t = await setup();
    await t.linkedin(lists);
    const before = names(t.draft(), section);
    t.change(FACTS[section], { action: 'delete' });
    t.settle(standing(section));
    await t.linkedin({ ...lists, ...CHANGED });
    expect(names(t.draft(), section)).toEqual(before);
    await t.linkedin({ ...lists, headline: 'Third headline' });
    expect(names(t.draft(), section)).toEqual(before);
  });

  it.each(SECTIONS)('факт снят последним: %s уходит и не возвращается', async (section) => {
    const t = await setup();
    await t.linkedin(lists);
    const before = names(t.draft(), section);
    t.change(FACTS[section], { action: 'delete' });
    await t.linkedin({ ...lists, ...CHANGED });
    expect(names(t.draft(), section)).toHaveLength(before.length - 1);
    await t.linkedin({ ...lists, headline: 'Third headline' });
    expect(names(t.draft(), section)).toHaveLength(before.length - 1);
  });

  it('курс без факта остаётся, убранный кандидатом не возвращается', async () => {
    const t = await setup();
    await t.linkedin(lists);
    await t.linkedin({ ...lists, ...CHANGED });
    expect(t.draft().courses).toHaveLength(1);
    await t.edit((current) => ({ ...current, courses: [] }));
    await t.linkedin({ ...lists, headline: 'Third headline' });
    expect(t.draft().courses ?? []).toHaveLength(0);
  });

  it('«О себе», которое стоит в профиле, снятый факт с тем же текстом не стирает', async () => {
    const t = await setup();
    await t.linkedin(lists);
    t.change(profile.about, { action: 'delete' });
    t.settle((current) => ({
      ...current,
      candidate: { ...current.candidate, aboutMemoryId: undefined },
    }));
    await t.linkedin({ ...lists, headline: 'SVP Technology' });

    expect(t.draft().candidate.about).toBe(profile.about);
  });

  it('источник прислал «О себе», которое кандидат снял раньше: в профиле остаётся нынешнее', async () => {
    const t = await setup();
    await t.linkedin({ ...lists, about: 'Text the candidate deleted.' });
    t.change('Text the candidate deleted.', { action: 'delete' });
    t.settle((current) => ({
      ...current,
      candidate: { ...current.candidate, about: 'Standing text.', aboutMemoryId: undefined },
    }));
    await t.linkedin({ ...lists, about: 'Text the candidate deleted.', headline: 'SVP Technology' });

    expect(t.draft().candidate.about).toBe('Standing text.');
  });

  it('снятое кандидатом не возвращается по более ранней редакции той же записи', async () => {
    const t = await setup();
    await t.linkedin(lists);
    await t.linkedin({ ...lists, languages: [{ name: 'Portuguese', cefr: 'C1' }] });
    t.change('Portuguese — C1', { action: 'delete' });
    for (const headline of ['Third headline', 'Fourth headline']) {
      await t.linkedin({ ...lists, headline, languages: [{ name: 'Portuguese', cefr: 'C1' }] });
      expect(t.draft().languages).toEqual([]);
    }
  });

  it('снятое прежним импортом возвращается следующим', async () => {
    const t = await setup();
    await t.linkedin(lists);
    t.change('Kafka', { action: 'delete' });
    t.settle(standing('skills'));
    const before = t.draft();
    const after = { ...before, skills: before.skills!.filter((skill) => skill.name !== 'Kafka') };
    t.settle(() => after);
    t.store.profileChangeLog.recordDraftChanges(t.id, before, after, 'import');
    await t.linkedin({ ...lists, ...CHANGED });

    expect(names(t.draft(), 'skills')).toEqual(['Docker', 'Kafka']);
  });

  it('«Вернуть» на снятом импортом держит запись, даже если её факт удалён', async () => {
    const t = await setup();
    await t.linkedin(lists);
    t.change('Kafka', { action: 'delete' });
    await t.linkedin({ ...lists, ...CHANGED });
    const entry = t.store.profileChangeLog
      .list(t.id, 0, 50)
      .entries.find((change) => change.label === 'Kafka' && change.actor === 'import' && !change.applied)!;
    await revertProfileChange(t.store, t.id, entry.id, async () => {
      throw new Error('no career command here');
    });
    expect(names(t.draft(), 'skills')).toContain('Kafka');
    await t.linkedin({ ...lists, headline: 'Third headline' });
    expect(names(t.draft(), 'skills')).toContain('Kafka');
    await t.linkedin({ ...lists, skills: ['Docker'], headline: 'Fourth headline' });
    expect(names(t.draft(), 'skills')).toContain('Kafka');
  });

  const RESUME = (note: string) =>
    [
      'Смирнова Ольга',
      'Опыт работы',
      'ООО «Северная Верфь», Мурманск — Руководитель проектов',
      'Март 2019 — настоящее время',
      note,
      'Навыки',
      'Сварка, Пайка',
    ].join('\n');

  it.each(['hh', 'file'] as const)('%s: навык на месте, хотя его прежний факт снят', async (source) => {
    const t = await setup();
    await t[source](RESUME('Вёл портфель проектов.'));
    expect(names(t.draft(), 'skills')).toEqual(['Сварка', 'Пайка']);
    t.change('Пайка', { action: 'delete' });
    t.settle(standing('skills'));
    await t[source](RESUME('Запустил учебный центр сварщиков.'));

    expect(names(t.draft(), 'skills')).toEqual(['Сварка', 'Пайка']);
  });

  it('контакты: своя ссылка и телефон остаются, повтор Telegram и LinkedIn не двоится', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => ({
      ...current,
      candidate: {
        ...current.candidate,
        contact: {
          ...current.candidate.contact,
          phone: '+351 000 000 000',
          links: ['https://github.com/jordan-synthetic', 't.me/jordan_synthetic', 'www.linkedin.com/in/jordan-synthetic'],
        },
      },
    }));
    await t.linkedin({
      ...CHANGED,
      contact: {
        links: ['https://jordan.example.com/'],
        telegram: 'https://t.me/jordan_synthetic',
        linkedinUrl: 'https://www.linkedin.com/in/jordan-synthetic/',
      },
    });

    expect(t.draft().candidate.contact).toMatchObject({
      phone: '+351 000 000 000',
      links: ['https://github.com/jordan-synthetic', 'https://jordan.example.com/'],
      telegram: 'https://t.me/jordan_synthetic',
    });
  });
});

describe('B949: профиль главный — описанное место площадка не дописывает', () => {
  const REWORDED = 'Heads the platform organisation and its roadmap.';
  const rewritten = {
    ...place,
    responsibilities: [REWORDED, NEW_LINE],
    employmentType: 'Self-employed',
    workplaceType: 'remote',
    location: 'Remote',
  };

  it('строки, формат и занятость не добавляются, прежние строки не уходят и на третьем импорте', async () => {
    const t = await setup();
    await t.linkedin();
    for (const headline of ['Second headline', 'Third headline']) {
      await t.linkedin({ headline, experience: [rewritten, older] });

      const entry = t.draft().experience[0]!;
      expect(t.lines('Northwind Labs')).toEqual([LINE, EXTRA]);
      expect(entry.employmentType).toBeUndefined();
      expect(entry.workplaceType).toBeUndefined();
      expect(entry.location).toBeUndefined();
      expect(t.facts()).not.toContain(REWORDED);
      expect(t.facts()).not.toContain(NEW_LINE);
    }
  });

  it('свои формат, занятость и город остаются, когда площадка прислала другие', async () => {
    const t = await setup();
    await t.linkedin({
      experience: [
        { ...place, employmentType: 'Full-time', workplaceType: 'on_site', location: 'Lisbon' },
        older,
      ],
    });
    await t.linkedin({ experience: [rewritten, older] });

    expect(t.draft().experience[0]).toMatchObject({
      employmentType: 'Full-time',
      workplaceType: 'on_site',
      location: 'Lisbon',
    });
  });

  it('пустой город описанного места не заполняется, новые навыки и места добавляются', async () => {
    const t = await setup();
    await t.linkedin();
    const added = { ...older, employer: 'Fabrikam', startDate: '2012-01', endDate: '2015-12' };
    await t.linkedin({
      experience: [{ ...place, location: 'Lisbon' }, older, added],
      skills: ['Docker', 'Kafka', 'Terraform'],
    });

    expect(t.draft().experience[0]!.location).toBeUndefined();
    expect(t.lines('Fabrikam')).toEqual(['Managed two delivery teams.']);
    expect(t.draft().skills?.map((skill) => skill.name)).toContain('Terraform');
  });

  const CONTACT = {
    email: 'jordan@example.com',
    phone: '+351 000 000 000',
    telegram: 'https://t.me/jordan_synthetic',
    location: 'Lisbon',
    links: [],
  };
  const OTHER = {
    email: 'other@example.com',
    phone: '+351 111 111 111',
    telegram: 'https://t.me/other_synthetic',
    location: 'Porto',
    links: [],
  };

  it('заполненные почта, телефон, Telegram и город площадка не меняет', async () => {
    const t = await setup();
    await t.linkedin({ contact: CONTACT });
    const origin = t.draft().candidate.locationOrigin;
    await t.linkedin({ contact: OTHER });

    expect(t.draft().candidate.contact).toMatchObject(CONTACT);
    expect(t.draft().candidate.locationOrigin).toEqual(origin);
    expect(t.facts()).not.toContain('Porto');
  });

  it('снятый кандидатом факт «О себе» текст больше не держит', async () => {
    const t = await setup();
    await t.linkedin();
    t.change(profile.about, { action: 'delete' });
    await t.linkedin(CHANGED);

    expect(t.draft().candidate.about).toBe(CHANGED.about);
  });

  it('пустые контакты, заголовок и «О себе» площадка заполняет', async () => {
    const t = await setup();
    await t.linkedin({ headline: undefined, about: undefined });
    await t.linkedin({ contact: CONTACT });

    expect(t.draft().candidate.contact).toMatchObject(CONTACT);
    expect(t.draft().candidate).toMatchObject({ headline: profile.headline, about: profile.about });
  });

  it('записи, которых на площадке больше нет, остаются вместе со своими фактами', async () => {
    const t = await setup();
    const full = {
      education: [
        { institution: 'Lisbon Technical University', qualification: 'MSc Physics' },
        { institution: 'Porto Business School', qualification: 'MBA' },
      ],
      languages: [{ name: 'Portuguese', cefr: 'B2' }, { name: 'English', cefr: 'C1' }],
      projects: [project, { name: 'Borealis' }],
      certifications: [{ name: 'Cloud Architect' }, { name: 'Scrum Master' }],
      courses: [{ name: 'Systems Thinking' }, { name: 'Public Speaking' }],
    };
    await t.linkedin(full);
    const known = t.facts();
    const less = Object.fromEntries(Object.entries(full).map(([key, items]) => [key, items.slice(0, 1)]));
    for (const headline of ['Second headline', 'Third headline']) {
      await t.linkedin({ ...less, headline, skills: ['Docker'], experience: [place] });

      const draft = t.draft();
      expect(draft.experience.map((entry) => entry.employer)).toEqual(['Northwind Labs', 'Contoso']);
      expect(draft.skills?.map((skill) => skill.name)).toEqual(['Docker', 'Kafka']);
      for (const section of ['education', 'languages', 'projects', 'certifications', 'courses'] as const) {
        expect(draft[section], section).toHaveLength(2);
      }
      expect(t.facts()).toEqual(expect.arrayContaining(known));
    }
  });

  it('hh.ru: навык и место, которых в резюме больше нет, остаются', async () => {
    const t = await setup();
    const resume = (...parts: string[]) => ['Смирнова Ольга', 'Опыт работы', ...parts].join('\n');
    const yard = ['ООО «Северная Верфь», Мурманск — Руководитель проектов', 'Март 2019 — настоящее время', 'Вёл портфель проектов.'];
    const plant = ['АО «Полюс», Мурманск — Бухгалтер', 'Март 2012 — Февраль 2019', 'Вёл учёт на заводе.'];
    await t.hh(resume(...yard, ...plant, 'Навыки', 'Сварка, Пайка'));
    const before = t.draft();
    expect(before.experience).toHaveLength(2);
    await t.hh(resume(...yard, 'Навыки', 'Сварка'));

    expect(t.draft().experience.map((entry) => entry.employer)).toEqual(before.experience.map((entry) => entry.employer));
    expect(t.draft().skills?.map((skill) => skill.name)).toEqual(['Сварка', 'Пайка']);
  });

  it('место без описания площадка заполняет', async () => {
    const t = await setup();
    await t.linkedin({ experience: [{ ...place, responsibilities: [] }, older] });
    await t.linkedin({ experience: [rewritten, older] });

    expect(t.lines('Northwind Labs')).toEqual([REWORDED, NEW_LINE]);
    expect(t.draft().experience[0]!.workplaceType).toBe('remote');
  });

  it('замена профиля источником берёт описание источника', async () => {
    const t = await setup();
    await t.linkedin();
    await t.linkedin({ experience: [rewritten, older] }, 'replace_profile');

    expect(t.lines('Northwind Labs')).toEqual([REWORDED, NEW_LINE]);
  });
});
