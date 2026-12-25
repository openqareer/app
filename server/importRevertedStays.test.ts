import { describe, expect, it } from 'vitest';
import type { PackageContent } from './domain/profilePackage';
import { revertProfileChange } from './orchestration/profileHistory';
import { editPlace, LINE, older, place, setup } from './testHelpers/importEdits';

type Setup = Awaited<ReturnType<typeof setup>>;
type Actor = 'candidate' | 'import';

const SKILLS = Array.from({ length: 26 }, (_, index) => `Synthetic Skill ${index + 1}`);
const OWN = ['Docker', 'Kafka'];
const names = (t: Setup) => (t.draft().skills ?? []).map((skill) => skill.name);
const history = (t: Setup, actor: Actor) => t.store.profileChangeLog.list(t.id, 0, 100, actor).entries;
const revert = (t: Setup, id: string) => revertProfileChange(t.store, t.id, id, async () => undefined);

async function revertSkills(t: Setup, actor: Actor, skills: readonly string[]) {
  const added = history(t, actor).filter((entry) => entry.section === 'skills' && skills.includes(entry.label));
  expect(added).toHaveLength(skills.length);
  for (const entry of added) await revert(t, entry.id);
}

const addSkills = (t: Setup, skills: readonly string[]) =>
  t.edit((current) => ({
    ...current,
    skills: [
      ...(current.skills ?? []),
      ...skills.map((name) => ({ id: `own-${name.replaceAll(' ', '-')}`, evidenceMemoryId: t.factId(LINE), name })),
    ],
  }));

describe('B951: снятое кнопкой «Вернуть» площадка не возвращает', () => {
  it.each<Actor>(['import', 'candidate'])(
    '26 навыков сняты «Вернуть» и не возвращаются, добавленный потом самим остаётся: добавил %s',
    async (actor) => {
      const t = await setup();
      await t.linkedin();
      if (actor === 'import') await t.linkedin({ skills: [...OWN, ...SKILLS] });
      else await addSkills(t, SKILLS);
      expect(names(t)).toHaveLength(28);
      await revertSkills(t, actor, SKILLS);
      expect(names(t).sort()).toEqual(OWN);

      await t.linkedin({ skills: [...OWN, ...SKILLS], headline: 'Second headline' });
      expect(names(t).sort()).toEqual(OWN);

      await addSkills(t, [SKILLS[0]!]);
      await t.linkedin({ skills: [...OWN, ...SKILLS], headline: 'Third headline' });
      expect(names(t).sort()).toEqual([...OWN, SKILLS[0]]);
    },
  );

  it('навык, который LinkedIn прислал впервые, добавляется', async () => {
    const t = await setup();
    await t.linkedin();
    await addSkills(t, [SKILLS[0]!]);
    await revertSkills(t, 'candidate', [SKILLS[0]!]);
    await t.linkedin({ skills: [...OWN, SKILLS[0]!, 'Terraform'] });

    expect(names(t).sort()).toEqual([...OWN, 'Terraform']);
  });

  it('поле, вписанное кандидатом и снятое «Вернуть», остаётся пустым, соседнее пустое заполняется', async () => {
    const t = await setup();
    const source = [place, { ...older, location: 'Porto' }];
    await t.linkedin();
    await t.edit(editPlace('Northwind Labs', { location: 'Lisbon' }));
    await revert(t, history(t, 'candidate')[0]!.id);
    await t.linkedin({ experience: [{ ...place, location: 'Madrid' }, source[1]] });

    expect(t.draft().experience.map((entry) => entry.location)).toEqual([undefined, 'Porto']);
  });

  it('«Вернуть» на «по настоящее время» прежнюю дату конца не держит', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit(editPlace('Contoso', { current: true, endDate: undefined }));
    await revert(t, history(t, 'candidate')[0]!.id);
    await t.linkedin({ experience: [place, { ...older, endDate: '2021-05' }] }, 'replace_profile');

    expect(t.draft().experience[1]).toMatchObject({ endDate: '2021-05', current: false });
  });

  it('отменённое исправление заполненного поля новый файл не держит', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit(editPlace('Northwind Labs', { title: 'CTO' }));
    await revert(t, history(t, 'candidate')[0]!.id);
    await t.linkedin({ experience: [{ ...place, title: 'SVP of Technology' }, older] }, 'replace_profile');

    expect(t.draft().experience[0]!.title).toBe('SVP of Technology');
  });
});

describe('B951: добавленное отменённым пакетом консультанта не возвращается', () => {
  const line = (over: Partial<PackageContent['lines'][number]>) =>
    ({ id: 'l1', kind: 'skill', group: '', text: '', sourceFactIds: [], ...over }) as PackageContent['lines'][number];

  it('навык пакета, который кандидат исправил, после отмены его собственный', async () => {
    const t = await setup();
    await t.linkedin();
    const packages = t.store.profilePackages;
    const id = packages.start(t.id, 'm1', { messageIds: ['m1'] })!;
    const lines = [line({ id: 'l1', text: 'Terraform' })];
    packages.settle(t.id, id, { status: 'proposed', content: { lines, droppedFactIds: [], messageIds: ['m1'] } });
    packages.apply(t.id, id, { excluded: [], edits: [] });
    await t.edit((current) => ({
      ...current,
      skills: current.skills?.map((item) => (item.name === 'Terraform' ? { ...item, name: 'Terraform Cloud' } : item)),
    }));
    expect(packages.revert(t.id, id)).toBe(true);
    expect(names(t).sort()).toEqual([...OWN, 'Terraform Cloud']);
    await t.linkedin({ headline: 'Second headline' }, 'replace_profile');
    expect(names(t).sort()).toEqual([...OWN, 'Terraform Cloud']);

    await t.linkedin({ skills: [...OWN, 'Terraform'], headline: 'Third headline' });
    expect(names(t).sort()).toEqual([...OWN, 'Terraform Cloud']);
  });

  it('навыки и «О себе» отменённого пакета остаются убранными, свой навык после отмены остаётся', async () => {
    const t = await setup();
    await t.linkedin({ about: undefined });
    const packages = t.store.profilePackages;
    const id = packages.start(t.id, 'm1', { messageIds: ['m1'] })!;
    const lines = [
      line({ id: 'l1', text: 'Terraform' }),
      line({ id: 'l2', text: 'Grafana' }),
      line({ id: 'l3', kind: 'about', text: 'Eleven product launches.', aboutMode: 'all' }),
    ];
    packages.settle(t.id, id, { status: 'proposed', content: { lines, droppedFactIds: [], messageIds: ['m1'] } });
    packages.apply(t.id, id, { excluded: [], edits: [] });
    expect(names(t).sort()).toEqual([...OWN, 'Grafana', 'Terraform'].sort());
    expect(packages.revert(t.id, id)).toBe(true);
    expect(names(t).sort()).toEqual(OWN);

    const source = { skills: [...OWN, 'Terraform', 'grafana', 'Ansible'], about: 'About text from LinkedIn.' };
    await t.linkedin(source);
    expect(names(t).sort()).toEqual(['Ansible', ...OWN]);
    expect(t.draft().candidate.about ?? '').toBe('');
    expect(history(t, 'candidate').filter((entry) => entry.section.startsWith('removed.'))).toEqual([]);

    await addSkills(t, ['Terraform']);
    await t.linkedin({ ...source, headline: 'Third headline' });
    expect(names(t).sort()).toEqual(['Ansible', ...OWN, 'Terraform']);
  });
});

describe('B951: запись добавили, сняли, вернули', () => {
  it('навык, добавленный снова после «Вернуть», замена профиля не убирает, а LinkedIn не удваивает', async () => {
    const t = await setup();
    await t.linkedin();
    await addSkills(t, ['Terraform']);
    await revertSkills(t, 'candidate', ['Terraform']);
    const evidenceMemoryId = t.factId(LINE);
    await t.edit((current) => ({
      ...current,
      skills: [...(current.skills ?? []), { id: 'again', evidenceMemoryId, name: 'Terraform' }],
    }));
    await t.linkedin({ headline: 'Second headline' }, 'replace_profile');
    expect(names(t).sort()).toEqual([...OWN, 'Terraform']);
    for (const headline of ['Third headline', 'Fourth headline']) {
      await t.linkedin({ skills: [...OWN, 'Terraform'], headline });
      expect(names(t).sort()).toEqual([...OWN, 'Terraform']);
    }
  });

  it('место, возвращённое «Вернуть» после удаления, импорт обновляет', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => ({
      ...current,
      experience: current.experience.filter((item) => item.employer !== 'Contoso'),
    }));
    await revert(t, history(t, 'candidate')[0]!.id);
    await t.linkedin({ experience: [place, { ...older, location: 'Porto' }] });

    expect(t.draft().experience.map((item) => item.employer)).toEqual([place.employer, 'Contoso']);
    expect(t.draft().experience[1]!.location).toBe('Porto');
  });
});

describe('B951: убранное в тестах и рекомендациях не возвращается', () => {
  const test = { name: 'Synthetic Aptitude Test', provider: 'Contoso', score: '90', year: '2020' };
  const other = { name: 'Synthetic English Test', provider: 'Fabrikam' };
  const advice = { recommender: 'Robin Vale', position: 'CTO', text: 'Delivered every release on time.' };
  const source = { tests: [test, other], recommendations: [advice] };

  it('убранные записи не возвращаются ни в профиль, ни в факты, в «Истории» служебных строк нет', async () => {
    const t = await setup();
    await t.linkedin(source);
    const before = t.facts().length;
    await t.edit((current) => ({
      ...current,
      tests: current.tests?.filter((item) => item.name !== test.name),
      recommendations: [],
    }));
    for (const headline of ['Second headline', 'Third headline']) {
      await t.linkedin({ ...source, headline });

      expect(t.draft().tests?.map((item) => item.name)).toEqual([other.name]);
      expect(t.draft().recommendations ?? []).toEqual([]);
      expect(t.facts().length).toBeLessThanOrEqual(before);
    }
    expect(history(t, 'candidate').filter((entry) => entry.section.startsWith('plain.'))).toEqual([]);
  });

  it('записи, которых нет в новом файле, человек не убирал: площадка их возвращает', async () => {
    const t = await setup();
    await t.linkedin(source);
    const before = t.draft();
    const without = { ...before, tests: [], recommendations: [] };
    t.store.profileChangeLog.recordDraftChanges(t.id, before, without, 'candidate', 'import');
    t.settle(() => without);
    await t.linkedin({ ...source, headline: 'Second headline' });

    expect(t.draft().tests).toHaveLength(2);
    expect(t.draft().recommendations).toHaveLength(1);
  });

  it('убранный тест без года не мешает пересданному', async () => {
    const t = await setup();
    await t.linkedin(source);
    await t.edit((current) => ({ ...current, tests: [] }));
    await t.linkedin({ tests: [other, { ...other, year: '2025' }], headline: 'Second headline' });

    expect(t.draft().tests?.map((item) => [item.name, String(item.year)])).toEqual([[other.name, '2025']]);
  });

  it('стёртые поля остаются пустыми, не стёртые прежние держатся', async () => {
    const t = await setup();
    await t.linkedin(source);
    await t.edit((current) => ({
      ...current,
      tests: current.tests?.map((item) => (item.name === test.name ? { ...item, score: undefined } : item)),
      recommendations: current.recommendations?.map((item) => ({ ...item, position: undefined })),
    }));
    for (const headline of ['Second headline', 'Third headline']) {
      await t.linkedin({ ...source, headline });

      const [first] = t.draft().tests!;
      expect([first!.provider, first!.score]).toEqual(['Contoso', undefined]);
      expect(t.draft().recommendations).toHaveLength(1);
      expect(t.draft().recommendations![0]!.position).toBeUndefined();
    }
  });

  it('переименованный, а потом убранный тест под прежним названием не возвращается', async () => {
    const t = await setup();
    await t.linkedin(source);
    await t.edit((current) => ({
      ...current,
      tests: current.tests?.map((item) => (item.name === test.name ? { ...item, name: 'Renamed Test' } : item)),
    }));
    await t.edit((current) => ({ ...current, tests: current.tests?.filter((item) => item.name !== 'Renamed Test') }));
    await t.linkedin({ ...source, headline: 'Second headline' });

    expect(t.draft().tests?.map((item) => item.name)).toEqual([other.name]);
  });

  it('тест, убранный и вписанный заново, файл без него не уводит, площадка не удваивает', async () => {
    const t = await setup();
    await t.linkedin(source);
    const removed = t.draft().tests!.find((item) => item.name === test.name)!;
    await t.edit((current) => ({ ...current, tests: current.tests?.filter((item) => item.id !== removed.id) }));
    await t.edit((current) => ({ ...current, tests: [...(current.tests ?? []), { ...removed, id: 'own-test' }] }));
    await t.linkedin({ tests: [other] }, 'replace_profile');
    expect(t.draft().tests?.map((item) => item.name).sort()).toEqual([test.name, other.name].sort());

    await t.linkedin({ ...source, headline: 'Third headline' });
    expect(t.draft().tests?.map((item) => item.name).sort()).toEqual([test.name, other.name].sort());
  });
});
