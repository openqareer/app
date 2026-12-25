import { describe, expect, it } from 'vitest';
import { CHANGED, editPlace, EXTRA, LINE, NEW_LINE, older, place, profile, project, setup } from './testHelpers/importEdits';

describe('B951: профиль главный — площадка дополняет, но заполненного не меняет', () => {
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

  it.each([
    ['с описанием', [LINE, EXTRA]],
    ['без описания', []],
  ])('снятые кандидатом формат, занятость и город не возвращаются и на третьем импорте: место %s', async (_name, responsibilities) => {
    const t = await setup();
    const source = {
      experience: [{ ...rewritten, responsibilities, location: 'Lisbon' }, older],
    };
    await t.linkedin(source);
    expect(t.draft().experience[0]).toMatchObject({ workplaceType: 'remote', employmentType: 'Self-employed', location: 'Lisbon' });
    await t.edit(editPlace('Northwind Labs', { workplaceType: undefined, employmentType: undefined, location: undefined }));

    for (const headline of ['Second headline', 'Third headline']) {
      await t.linkedin({ ...source, headline });

      const entry = t.draft().experience[0]!;
      expect([entry.workplaceType, entry.employmentType, entry.location]).toEqual([undefined, undefined, undefined]);
    }
  });

  it('пустой город заполняется, «Remote» вместо города нет, новые навыки и места добавляются', async () => {
    const t = await setup();
    await t.linkedin();
    const added = { ...older, employer: 'Fabrikam', startDate: '2012-01', endDate: '2015-12' };
    await t.linkedin({
      experience: [{ ...place, location: 'Lisbon' }, { ...older, location: 'Remote' }, added],
      skills: ['Docker', 'Kafka', 'Terraform'],
    });

    expect(t.draft().experience.map((entry) => entry.location)).toEqual(['Lisbon', undefined, undefined]);
    expect(t.lines('Fabrikam')).toEqual(['Managed two delivery teams.']);
    expect(t.draft().skills?.map((skill) => skill.name)).toContain('Terraform');
  });

  it('должность, даты и «по настоящее время» места без правок не меняются', async () => {
    const t = await setup();
    await t.linkedin();
    const before = t.draft().experience;
    const known = t.facts();
    await t.linkedin({
      experience: [
        { ...place, title: 'SVP Technology', current: false, endDate: '2026-11' },
        { ...older, startDate: '2016-04', endDate: '2021-01' },
      ],
    });

    expect(t.draft().experience).toEqual(before);
    expect([...t.facts()].sort()).toEqual([...known].sort());
  });

  it('пустые даты места заполняются, и факт о месте говорит то же', async () => {
    const t = await setup();
    const undated = { ...older, startDate: undefined, endDate: undefined };
    await t.linkedin({ experience: [place, undated] });
    await t.linkedin({ experience: [place, older] });

    const entry = t.draft().experience[1]!;
    expect(entry).toMatchObject({ startDate: '2016-01', endDate: '2021-02', current: false });
    const fact = t.store.getSnapshot(t.id).memory.find((item) => item.id === entry.chronologyMemoryId);
    expect(fact?.statement).toContain('2016-01 — 2021-02');
  });

  const RECORDS = {
    education: [{ institution: 'Lisbon Technical University', qualification: 'MSc Physics', endDate: '2009' }],
    languages: [{ name: 'Portuguese', cefr: 'B2' }],
    projects: [project],
  };

  it('заполненные поля образования, языков и проектов не меняются, пустые заполняются', async () => {
    const t = await setup();
    await t.linkedin(RECORDS);
    const known = t.facts();
    await t.linkedin({
      education: [{ ...RECORDS.education[0], startDate: '2004', endDate: '2010' }],
      languages: [{ name: 'Portuguese', cefr: 'C1' }],
      projects: [{ ...project, description: 'Another description.', startDate: '2020-01' }],
    });

    const draft = t.draft();
    expect(draft.education[0]).toMatchObject({ startDate: '2004', endDate: '2009' });
    expect(draft.languages[0]).toMatchObject({ cefr: 'B2' });
    expect(draft.projects?.[0]).toMatchObject({ description: project.description, startDate: '2020-01' });
    expect([...t.facts()].sort()).toEqual([...known].sort());
  });

  const DIPLOMA = { qualification: 'MSc Physics', startDate: '2004', endDate: '2009' };
  const CERTIFICATE = { issuer: 'Contoso Academy', issuedAt: '2020-05', credentialId: 'CA-1' };

  it('стёртые кандидатом поля образования, языка и проекта площадка не заполняет и на третьем импорте', async () => {
    const t = await setup();
    const source = {
      ...RECORDS,
      education: [{ ...RECORDS.education[0], startDate: '2004' }],
      projects: [{ ...project, startDate: '2020-01' }],
    };
    await t.linkedin(source);
    await t.edit((current) => ({
      ...current,
      education: current.education.map((item) => ({ ...item, startDate: undefined, endDate: undefined })),
      languages: current.languages.map((item) => ({ ...item, cefr: undefined })),
      projects: current.projects?.map((item) => ({ ...item, description: undefined, startDate: undefined })),
    }));

    for (const headline of ['Second headline', 'Third headline']) {
      await t.linkedin({ ...source, headline });

      const { education, languages, projects } = t.draft();
      expect(education).toHaveLength(1);
      expect([education[0]!.startDate, education[0]!.endDate]).toEqual([undefined, undefined]);
      expect(languages.map((item) => item.cefr)).toEqual([undefined]);
      expect(projects?.map((item) => [item.description, item.startDate])).toEqual([[undefined, undefined]]);
    }
  });

  it('переименованный на площадке вуз или сертификат второй записью не встаёт', async () => {
    const t = await setup();
    await t.linkedin({
      education: [{ institution: 'Lisbon Technical University', ...DIPLOMA }],
      certifications: [{ name: 'Cloud Architect', ...CERTIFICATE }],
    });
    const known = t.facts();
    for (const headline of ['Second headline', 'Third headline']) {
      await t.linkedin({
        headline,
        education: [{ institution: 'University of Lisbon', ...DIPLOMA }],
        certifications: [{ name: 'Solutions Architect', ...CERTIFICATE }],
      });
      expect(t.draft().education.map((item) => item.institution)).toEqual(['Lisbon Technical University']);
      expect(t.draft().certifications?.map((item) => item.name)).toEqual(['Cloud Architect']);
      expect([...t.facts()].sort()).toEqual([...known].sort());
    }
  });

  it('запись с hh.ru переименованной записью LinkedIn не считается: новая добавляется', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => ({
      ...current,
      education: [{ id: 'own-edu', evidenceMemoryId: t.factId(LINE), institution: 'Porto Business School', ...DIPLOMA }],
    }));
    await t.linkedin({ education: [{ institution: 'University of Lisbon', ...DIPLOMA }] });

    expect(t.draft().education.map((item) => item.institution).sort()).toEqual([
      'Porto Business School',
      'University of Lisbon',
    ]);
  });

  it('два теста с одним названием и разными годами не сливаются', async () => {
    const t = await setup();
    const tests = [
      { name: 'TOEFL', year: '2015', score: '95' },
      { name: 'TOEFL', year: '2020', score: '110' },
    ];
    await t.linkedin({ tests });
    await t.linkedin({ tests: [...tests].reverse(), headline: 'Second headline' });

    const found = (t.draft().tests ?? []).map((item) => [String(item.year), item.score]).sort();
    expect(found).toEqual([['2015', '95'], ['2020', '110']]);
    expect(new Set(t.draft().tests?.map((item) => item.id)).size).toBe(2);
  });

  it('прежний факт записи снят: новый говорит то же, что поля профиля', async () => {
    const t = await setup();
    await t.linkedin(RECORDS);
    t.settle((current) => ({
      ...current,
      languages: current.languages.map((item) => ({ ...item, evidenceMemoryId: 'earlier-fact' })),
    }));
    await t.linkedin({ languages: [{ name: 'Portuguese', cefr: 'C1' }] });

    const [language] = t.draft().languages;
    expect(language?.cefr).toBe('B2');
    const fact = t.store.getSnapshot(t.id).memory.find((item) => item.id === language?.evidenceMemoryId);
    expect(fact?.statement).toBe('Portuguese — B2');
  });

  it('пара неоднозначна или прежняя запись на месте: новая запись добавляется', async () => {
    const t = await setup();
    const first = { institution: 'Lisbon Technical University', ...DIPLOMA };
    const second = { institution: 'Porto Business School', ...DIPLOMA };
    const third = { institution: 'University of Lisbon', ...DIPLOMA };
    await t.linkedin({ education: [first] });
    await t.linkedin({ education: [first, second] });
    expect(t.draft().education).toHaveLength(2);
    await t.linkedin({ education: [third] });

    expect(t.draft().education.map((item) => item.institution)).toContain('University of Lisbon');
    expect(t.draft().education).toHaveLength(3);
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

  it.each(['email', 'phone', 'telegram', 'location'] as const)(
    'стёртое кандидатом не возвращается, пока он сам не введёт: %s',
    async (field) => {
      const t = await setup();
      const contactOf = () => t.draft().candidate.contact as Record<string, unknown>;
      const put = (value: string | undefined) =>
        t.edit((current) => ({
          ...current,
          candidate: { ...current.candidate, contact: { ...current.candidate.contact, [field]: value } },
        }));
      await t.linkedin({ contact: CONTACT });
      await put(undefined);
      for (const headline of ['Second headline', 'Third headline']) {
        await t.linkedin({ headline, contact: CONTACT });
        expect(contactOf()[field]).toBeUndefined();
      }
      if (field === 'location') expect(t.facts()).not.toContain('Lisbon');
      await put(OTHER[field]);
      await t.linkedin({ contact: CONTACT });
      expect(contactOf()[field]).toBe(OTHER[field]);
      const history = t.store.profileChangeLog.list(t.id, 0, 50);
      expect(history.entries.filter((entry) => entry.section.startsWith('contact'))).toEqual([]);
      expect(history.total).toBe(history.entries.length);
    },
  );

  it('стёртый заголовок не возвращается', async () => {
    const t = await setup();
    await t.linkedin();
    await t.edit((current) => ({ ...current, candidate: { ...current.candidate, headline: undefined } }));
    await t.linkedin(CHANGED);

    expect(t.draft().candidate.headline ?? '').toBe('');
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
