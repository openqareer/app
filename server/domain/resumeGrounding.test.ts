import { describe, expect, it } from 'vitest';
import { PDFJS_LAYOUT_RESUME } from '../../src/features/workspace/resumePdfLayoutFixtures';
import { parseResumeContent, type ParsedResume } from '../../src/features/workspace/resumeParser';
import { normalizeResumeSourceText } from '../../src/features/workspace/resumeSourceText';
import { matchKey } from './resumeGroundingText';
import { preferStructuredResume } from './resumeStructuring';

/**
 * B811: a model answer that invents what the text does not say, as one was seen to do on a real
 * resume: a city nobody wrote, an employer made of a project name, a placeholder «не указан»,
 * months out of nowhere, a school year that is not in the text, a level of English nobody stated,
 * fewer schools and courses than the document has. Nothing of it may reach the profile.
 */
const rules = parseResumeContent(normalizeResumeSourceText(PDFJS_LAYOUT_RESUME));
const place = (index: number) => rules.experience[index];

function inventedAnswer(): ParsedResume {
  const experience = rules.experience.map((entry) => ({ ...entry }));
  experience[7] = {
    ...experience[7],
    employer: 'Партнёры проекта «Новый склад Омск»',
    location: 'Омск',
    startDate: '2007-01',
    endDate: '2009-12',
  };
  experience[8] = { ...experience[8], employer: 'Складская компания (не указана)', location: 'Москва' };
  experience[9] = { ...experience[9], employer: 'Транспортные компании (не указаны)', title: 'Космонавт-испытатель' };
  experience[3] = { ...experience[3], location: 'Москва' };
  return {
    ...rules,
    contact: { ...rules.contact, location: 'Москва' },
    experience,
    education: [
      {
        institution: 'Южный технический университет',
        qualification: 'Инженер-механик',
        startDate: '1988-09',
        endDate: '1999-06',
      },
      { institution: 'Академия народного хозяйства', endDate: '2003-06' },
    ],
    courses: [{ name: 'Управление запасами и складом', year: '2018' }],
    languages: [{ name: 'Английский', cefr: 'C1' }, { name: 'Итальянский' }],
    skills: ['Python', 'Kubernetes', 'WMS'],
  };
}

const merged = preferStructuredResume(inventedAnswer(), rules);

describe('B811: город — только из текста', () => {
  it('города кандидата нет в тексте — поле пусто', () => {
    expect(merged.contact.location).toBeUndefined();
  });

  it('города мест, которых нет в тексте или которые стоят только в названии проекта, не записываются', () => {
    expect(merged.experience.map((entry) => entry.location ?? '')).toEqual(rules.experience.map(() => ''));
  });
});

describe('B811: работодатель — только из текста', () => {
  it('работодатель из названия проекта заменяется работодателем, которого прочитали правила', () => {
    expect(merged.experience[7].employer).toBe(place(7).employer);
    expect(merged.experience[7].employer).toBe('Северная Дистрибуция');
  });

  it('«не указана» не попадает в данные: берётся значение правил', () => {
    expect(merged.experience[8].employer).toBe('Северная Дистрибуция');
  });

  it('нет и у правил — поле пустое, без заглушек', () => {
    expect(merged.experience[9].employer).toBe('');
    expect(JSON.stringify(merged)).not.toMatch(/не указан/u);
  });

  it('должность, которой нет в тексте, не записывается', () => {
    expect(merged.experience[9].title).toBe('');
  });
});

describe('B811: месяц без опоры отбрасывается, год остаётся', () => {
  it('2007–2009 остаётся годами', () => {
    expect(merged.experience[7]).toMatchObject({ startDate: '2007', endDate: '2009' });
  });

  it('месяц, который назван в тексте, сохраняется; назван другой — отбрасывается', () => {
    const text = `${PDFJS_LAYOUT_RESUME}\nМарт 2020 – работа началась\n03.2019 - окончание сертификации`;
    const withMonth = parseResumeContent(normalizeResumeSourceText(text));
    const answer = { ...inventedAnswer(), rawText: withMonth.rawText };
    const experience = answer.experience.map((entry) => ({ ...entry }));
    experience[1] = { ...experience[1], startDate: '2020-03', endDate: '2022-12' };
    const courses = [{ name: 'Управление запасами и складом', year: '2019-03' }];
    const result = preferStructuredResume({ ...answer, experience, courses }, withMonth);
    expect(result.experience[1]).toMatchObject({ startDate: '2020-03', endDate: '2022' });
    expect(result.courses.find((entry) => entry.name.includes('Управление запасами'))?.year).toBe('2019-03');
  });
});

describe('B811: образование и курсы не беднеют', () => {
  it('записей столько, сколько прочитали правила', () => {
    expect(merged.education).toHaveLength(rules.education.length);
    expect(merged.courses).toHaveLength(rules.courses.length);
    expect(merged.education.map((entry) => entry.institution)).toContain('Nordic Supply Chain Academy, Hamburg');
  });

  it('начало учёбы и месяц окончания, которых нет в тексте, не записываются', () => {
    const first = merged.education.find((entry) => entry.institution.startsWith('Южный'));
    expect(first?.startDate).toBeUndefined();
    expect(first?.endDate).toBe('1999');
  });

  it('квалификация, которой нет в тексте, не записывается', () => {
    const first = merged.education.find((entry) => entry.institution.startsWith('Южный'));
    expect(first?.qualification ?? '').not.toBe('Инженер-механик');
  });

  it('год курса, которого нет в тексте, заменяется годом, прочитанным правилами', () => {
    const course = merged.courses.find((entry) => entry.name.includes('Управление запасами'));
    expect(course?.year).toBe('2019');
  });
});

describe('B811: ответ модели, который повторяет или растягивает записи текста', () => {
  const answer = (patch: Partial<ParsedResume>) => preferStructuredResume({ ...inventedAnswer(), ...patch }, rules);

  it('год учёбы без периода — год окончания, начало не выдумывается', () => {
    const education = rules.education.map((entry) => ({
      ...entry,
      startDate: entry.endDate,
    }));
    expect(answer({ education }).education.every((entry) => entry.startDate === undefined)).toBe(true);
  });

  it('повтор той же записи образования не добавляется', () => {
    const education = [...rules.education, { ...rules.education[0], startDate: undefined }];
    expect(answer({ education }).education).toHaveLength(rules.education.length);
  });

  it('хвост названия должности не становится работодателем', () => {
    const experience = rules.experience.map((entry) => ({ ...entry }));
    experience[7] = { ...experience[7], employer: 'проект по запуску распределительного центра для сети «Дом и Сад»' };
    expect(answer({ experience }).experience[7].employer).toBe('Северная Дистрибуция');
  });

  it('должность, обрезанная моделью, остаётся целой строкой, прочитанной правилами', () => {
    const experience = rules.experience.map((entry) => ({ ...entry }));
    experience[7] = { ...experience[7], title: 'Руководитель проекта «Новый склад Омск»' };
    expect(answer({ experience }).experience[7].title).toBe(rules.experience[7].title);
  });

  it('месяц соседней записи списка курсов курсу не приписывается', () => {
    const courses = rules.courses.map((entry) => ({ ...entry, year: `${entry.year}-10` }));
    expect(answer({ courses }).courses.map((entry) => entry.year)).toEqual(rules.courses.map((entry) => entry.year));
  });
});

describe('B811: уровень языка и навыки', () => {
  it('«свободно» не становится C1', () => {
    expect(merged.languages.find((entry) => entry.name.startsWith('Англ'))?.cefr).toBeUndefined();
  });

  it('язык, который модель пропустила, остаётся', () => {
    expect(merged.languages).toHaveLength(2);
  });

  it('навыки — только дословно из текста', () => {
    expect(merged.skills).toContain('WMS');
    expect(merged.skills).not.toContain('Python');
    expect(merged.skills).not.toContain('Kubernetes');
  });
});

describe('B811: одно непонятое место не отправляет всё на перечитывание', () => {
  it('места, которые правила читали верно, остаются как есть при ответе модели без мест', () => {
    const result = preferStructuredResume({ ...inventedAnswer(), experience: [] }, rules);
    expect(result.experience.map((entry) => entry.employer)).toEqual(rules.experience.map((entry) => entry.employer));
  });

  it('место, которого модель не вернула, не теряется', () => {
    const answer = { ...inventedAnswer(), experience: inventedAnswer().experience.slice(0, 4) };
    const result = preferStructuredResume(answer, rules);
    expect(result.experience.filter((entry) => entry.title !== '')).toHaveLength(
      rules.experience.filter((entry) => entry.title !== '').length,
    );
  });
});

describe('B811: хорошее чтение моделью не беднеет', () => {
  it('ответ модели, повторяющий текст, сохраняет все записи', () => {
    const good = preferStructuredResume({ ...rules, experience: rules.experience.map((entry) => ({ ...entry })) }, rules);
    expect(good.experience).toHaveLength(rules.experience.length);
    expect(good.education).toHaveLength(rules.education.length);
    expect(good.courses).toHaveLength(rules.courses.length);
    expect(good.experience.map((entry) => entry.employer)).toEqual(rules.experience.map((entry) => entry.employer));
  });
});

describe('B811: слова, которые не даты, и повтор периода', () => {
  it('«по наст. время» не становится датой окончания', () => {
    const experience = rules.experience.map((entry) => ({ ...entry }));
    experience[0] = { ...experience[0], endDate: 'по наст. время' };
    const result = preferStructuredResume({ ...inventedAnswer(), experience }, rules);
    expect(result.experience[0].endDate).toBeUndefined();
    expect(result.experience[0].current).toBe(true);
  });

  it('клиент из пункта обязанностей не становится работодателем', () => {
    const experience = rules.experience.map((entry) => ({ ...entry }));
    experience[8] = { ...experience[8], employer: 'сети «Дом и Сад»' };
    expect(preferStructuredResume({ ...inventedAnswer(), experience }, rules).experience[8].employer).toBe(
      'Северная Дистрибуция',
    );
  });

  it('работодатель из строк другого места этому месту не приписывается', () => {
    const experience = rules.experience.map((entry) => ({ ...entry }));
    experience[9] = { ...experience[9], employer: 'Северная Дистрибуция', title: '' };
    expect(preferStructuredResume({ ...inventedAnswer(), experience }, rules).experience[9].employer).toBe('');
  });

  it('второе место за период, который правила уже прочитали, не появляется', () => {
    const extra = { ...rules.experience[2], title: 'Директор по операциям', employer: 'Мегастор' };
    const answer = { ...inventedAnswer(), experience: [...inventedAnswer().experience, extra] };
    expect(preferStructuredResume(answer, rules).experience).toHaveLength(rules.experience.length);
  });
});

describe('B811: пункты, «О себе» и места, которые модель нашла сама', () => {
  const withPlace = (index: number, patch: Partial<ParsedResume['experience'][number]>) => {
    const experience = rules.experience.map((entry) => ({ ...entry }));
    experience[index] = { ...experience[index], ...patch };
    return preferStructuredResume({ ...inventedAnswer(), experience }, rules);
  };
  const real = rules.experience[2].responsibilities[0];

  it('выдуманный пункт не попадает в место, настоящий остаётся', () => {
    const invented = 'Увеличил оборот в три раза за один год';
    const result = withPlace(2, { responsibilities: [real, invented], achievements: [] });
    expect(result.experience[2].responsibilities).toContain(real);
    expect(result.experience[2].responsibilities).not.toContain(invented);
  });

  it('если ни один пункт не нашёлся в тексте, берутся пункты правил', () => {
    const result = withPlace(2, { responsibilities: ['Придуманная обязанность'], achievements: ['Придуманное достижение'] });
    expect(result.experience[2].responsibilities).toEqual(rules.experience[2].responsibilities);
    expect(result.experience[2].achievements).toEqual(rules.experience[2].achievements);
  });

  it('пункт с чужим числом не принимается', () => {
    const invented = 'Собрана и обучена смена из шестидесяти человек';
    const result = withPlace(2, { responsibilities: [real, invented] });
    expect(result.experience[2].responsibilities).not.toContain(invented);
  });

  it('пункт чужого места, который есть в тексте, не принимается', () => {
    const foreign = rules.experience[1].responsibilities.at(-1)!;
    const result = withPlace(2, { responsibilities: [real, foreign] });
    expect(result.experience[2].responsibilities).not.toContain(foreign);
  });

  it('пункт с другим переносом строки и знаками принимается', () => {
    const wrapped = real.replace(/; /u, ';\n  ').toUpperCase();
    expect(withPlace(2, { responsibilities: [wrapped] }).experience[2].responsibilities).toContain(wrapped);
  });

  it('выдуманное «О себе» заменяется «О себе» правил', () => {
    const result = preferStructuredResume({ ...inventedAnswer(), about: 'Опытный руководитель, вдвое увеличил выручку.' }, rules);
    expect(result.about).toBe(rules.about);
  });

  it('строки «О себе», которые есть в тексте, сохраняются', () => {
    const line = rules.about!.split('\n')[0];
    const result = preferStructuredResume({ ...inventedAnswer(), about: `${line}\nВыдуманная строка.` }, rules);
    expect(result.about).toBe(line);
  });

  it('два места с одного года начала, из которых правила прочитали одно, остаются оба', () => {
    const second = {
      ...rules.experience[8],
      title: 'Кладовщик',
      employer: 'Транспортная компания «Магистраль-Юг»',
      startDate: '2005',
      endDate: '2007',
      responsibilities: [],
      achievements: [],
    };
    const answer = { ...inventedAnswer(), experience: [...inventedAnswer().experience, second] };
    const result = preferStructuredResume(answer, rules);
    expect(result.experience).toHaveLength(rules.experience.length + 1);
  });

  it('места без дат не выбрасываются из-за одного места правил без даты', () => {
    const undated = { ...rules, experience: rules.experience.map((entry, index) => (index === 9 ? { ...entry, startDate: undefined, endDate: undefined } : entry)) };
    const model = (title: string, employer: string) => ({
      ...rules.experience[8],
      title,
      employer,
      startDate: undefined,
      endDate: undefined,
      responsibilities: ['Работал в разные годы кладовщиком, диспетчером и экспедитором, затем сменным мастером'],
      achievements: [],
    });
    const answer = {
      ...inventedAnswer(),
      experience: [...inventedAnswer().experience, model('Кладовщик', 'Транспортная компания «Магистраль-Юг»'), model('Диспетчер', 'склад «Южный»')],
    };
    const titles = preferStructuredResume(answer, undated).experience.map((entry) => entry.title);
    expect(titles).toContain('Кладовщик');
    expect(titles).toContain('Диспетчер');
  });

  it('настоящий повтор — тот же период и то же название — отбрасывается', () => {
    const repeat = { ...rules.experience[2], responsibilities: [], achievements: [] };
    const answer = { ...inventedAnswer(), experience: [...inventedAnswer().experience, repeat] };
    expect(preferStructuredResume(answer, rules).experience).toHaveLength(rules.experience.length);
  });
});

describe('B811: пункты, которые модель пропустила, возвращаются из правил', () => {
  const all = (place: ParsedResume['experience'][number]) => [...place.responsibilities, ...place.achievements];
  const answerWith = (index: number, patch: Partial<ParsedResume['experience'][number]>) => {
    const experience = rules.experience.map((entry) => ({ ...entry }));
    experience[index] = { ...experience[index], ...patch };
    return preferStructuredResume({ ...inventedAnswer(), experience }, rules);
  };
  const sourceKey = matchKey(normalizeResumeSourceText(PDFJS_LAYOUT_RESUME));
  const inDocument = (bullets: readonly string[]) =>
    [...bullets].sort((a, b) => sourceKey.indexOf(matchKey(a)) - sourceKey.indexOf(matchKey(b)));
  const place = { ...rules.experience[2], responsibilities: inDocument(rules.experience[2].responsibilities) };

  it('пункт, который модель убрала, возвращается на своё место по порядку документа', () => {
    const [first, ...rest] = place.responsibilities;
    const result = answerWith(2, { responsibilities: rest });
    expect(result.experience[2].responsibilities).toEqual([first, ...rest]);
  });

  it('пункт из середины тоже возвращается', () => {
    const kept = place.responsibilities.filter((_, index) => index !== 2);
    const result = answerWith(2, { responsibilities: kept });
    expect(result.experience[2].responsibilities).toEqual(place.responsibilities);
  });

  it('два пункта, склеенные моделью в один, не удваиваются', () => {
    const [first, a, b, ...rest] = place.responsibilities;
    const glued = `${a} ${b}`;
    const result = answerWith(2, { responsibilities: [first, glued, ...rest] });
    expect(result.experience[2].responsibilities).toEqual([first, glued, ...rest]);
  });

  it('пункт, перенесённый моделью из обязанностей в достижения, не удваивается', () => {
    const [moved, ...rest] = place.responsibilities;
    const result = answerWith(2, { responsibilities: rest, achievements: [moved, ...place.achievements] });
    expect(all(result.experience[2]).filter((bullet) => bullet === moved)).toHaveLength(1);
  });

  it('пункты, которые модель дала сама и текст говорит, не теряются', () => {
    const result = answerWith(2, { responsibilities: place.responsibilities });
    expect(result.experience[2].responsibilities).toEqual(place.responsibilities);
  });
});


describe('B811: повторы, которые модель получает, переписывая одну и ту же запись', () => {
  const sourceKey = matchKey(normalizeResumeSourceText(PDFJS_LAYOUT_RESUME));
  const inDocument = (bullets: readonly string[]) =>
    [...bullets].sort((a, b) => sourceKey.indexOf(matchKey(a)) - sourceKey.indexOf(matchKey(b)));
  const all = (place: ParsedResume['experience'][number]) => [...place.responsibilities, ...place.achievements];
  const answerWith = (index: number, patch: Partial<ParsedResume['experience'][number]>) => {
    const experience = rules.experience.map((entry) => ({ ...entry }));
    experience[index] = { ...experience[index], ...patch };
    return preferStructuredResume({ ...inventedAnswer(), experience }, rules);
  };
  const place = { ...rules.experience[2], responsibilities: inDocument(rules.experience[2].responsibilities) };

  it('вуз, названный короче записи правил, — та же запись', () => {
    const education = [...rules.education, { institution: 'Rotterdam' }];
    const result = preferStructuredResume({ ...inventedAnswer(), education }, rules);
    expect(result.education).toHaveLength(rules.education.length);
  });

  it('пункт, из которого модель убрала начало, остаётся одним полным пунктом', () => {
    const [first, second, ...rest] = place.responsibilities;
    const cut = second.split(' ').slice(1).join(' ');
    const result = answerWith(2, { responsibilities: [first, cut, ...rest] });
    expect(all(result.experience[2]).filter((bullet) => bullet.includes(cut))).toEqual([second]);
  });

  it('конец пункта, вынесенный моделью отдельным пунктом, не дублирует полный', () => {
    const [first, second, ...rest] = place.responsibilities;
    const tail = second.split(' ').slice(-3).join(' ');
    const result = answerWith(2, { responsibilities: [first, second, ...rest], achievements: [tail] });
    expect(all(result.experience[2]).filter((bullet) => bullet.includes(tail))).toEqual([second]);
  });
});

describe('B811: два диплома одного вуза и короткий пункт внутри длинного', () => {
  const first = rules.education[0];
  const oneDiploma = { ...rules, education: [first] };
  const second = { institution: first.institution, endDate: '2003' };

  it('два диплома одного вуза с разными годами остаются двумя записями', () => {
    const result = preferStructuredResume({ ...inventedAnswer(), education: [first, second] }, oneDiploma);
    expect(result.education.map((entry) => yearOfEnd(entry.endDate))).toEqual(['1999', '2003']);
  });

  it('тот же вуз и тот же год с другой квалификацией — другая запись', () => {
    const named = { institution: 'Южный технический университет', qualification: 'факультет транспорта', endDate: '1999' };
    const other = { ...named, qualification: 'экономист - логист' };
    const result = preferStructuredResume({ ...inventedAnswer(), education: [named, other] }, oneDiploma);
    expect(result.education).toHaveLength(2);
  });

  it('тот же вуз, год и квалификация, записанные иначе, — одна запись', () => {
    const named = { institution: 'Южный технический университет', qualification: 'факультет транспорта', endDate: '1999' };
    const again = { ...named, qualification: 'Факультет Транспорта' };
    const result = preferStructuredResume({ ...inventedAnswer(), education: [named, again] }, oneDiploma);
    expect(result.education).toHaveLength(1);
  });

  it('тот же вуз без года и квалификации — повтор, не новая запись', () => {
    const bare = { institution: first.institution };
    const result = preferStructuredResume({ ...inventedAnswer(), education: [first, bare] }, oneDiploma);
    expect(result.education).toHaveLength(1);
  });

  const sourceKey = matchKey(normalizeResumeSourceText(PDFJS_LAYOUT_RESUME));
  const bulletsOf = rules.experience[2].responsibilities
    .slice()
    .sort((a, b) => sourceKey.indexOf(matchKey(a)) - sourceKey.indexOf(matchKey(b)));
  const long = bulletsOf[2];
  const short = long.split(' ').slice(-3).join(' ');
  const withShortLine = {
    ...rules,
    experience: rules.experience.map((entry, index) =>
      index === 2 ? { ...entry, responsibilities: [long, short], achievements: [] } : entry,
    ),
  };
  const place = (index: number, responsibilities: string[]) =>
    rules.experience.map((entry, at) => (at === index ? { ...entry, responsibilities, achievements: [] } : entry));

  it('короткий пункт, прочитанный правилами отдельной строкой, не пропадает, когда модель дала оба', () => {
    const result = preferStructuredResume(
      { ...inventedAnswer(), experience: place(2, [long, short]) },
      withShortLine,
    );
    expect(result.experience[2].responsibilities).toContain(short);
    expect(result.experience[2].responsibilities).toContain(long);
  });

  it('короткий пункт возвращается, когда модель дала только длинный', () => {
    const result = preferStructuredResume({ ...inventedAnswer(), experience: place(2, [long]) }, withShortLine);
    expect(result.experience[2].responsibilities).toContain(short);
    expect(result.experience[2].responsibilities).toContain(long);
  });
});

const yearOfEnd = (value: string | undefined) => value?.slice(0, 4);

