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
  return { store, id: candidate.id, linkedin, file, edit, draft, facts, lines, factId, change };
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

  it('должность и компания остаются, новая строка и новое место добавляются', async () => {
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
    expect(t.lines('Northwind Group')).toEqual([LINE, EXTRA, NEW_LINE]);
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

    expect(t.draft().candidate).toMatchObject({ about: line.text, headline: CHANGED.headline });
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

  it('нетронутые поля обновляются из источника', async () => {
    const t = await setup();
    await t.linkedin();
    await t.linkedin({ ...CHANGED, experience: [{ ...place, title: 'SVP Technology' }, older] });

    expect(t.draft().candidate).toMatchObject(CHANGED);
    expect(t.draft().experience[0]!.title).toBe('SVP Technology');
  });

  it('«Вернуть» на правке импорта держит прежнее значение', async () => {
    const t = await setup();
    await t.linkedin();
    await t.linkedin(CHANGED);
    const { entries } = t.store.profileChangeLog.list(t.id, 0, 20, 'import');
    const about = entries.find((entry) => entry.section === 'about' && entry.previous)!;
    await revertProfileChange(t.store, t.id, about.id, async () => undefined);
    await t.linkedin({ ...CHANGED, headline: 'Third headline' });

    expect(t.draft().candidate).toMatchObject({ about: profile.about, headline: 'Third headline' });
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
    await t.edit((current) => ({ ...current, candidate: { ...current.candidate, about: 'My own words.' } }));
    const [entry] = t.store.profileChangeLog.list(t.id, 0, 1, 'candidate').entries;
    t.store.profileChangeLog.markReverted(t.id, entry!.id, new Date().toISOString());
    await t.linkedin(CHANGED);

    expect(t.draft().candidate.about).toBe(CHANGED.about);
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
