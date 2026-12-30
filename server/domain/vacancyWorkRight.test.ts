import { describe, expect, it } from 'vitest';
import type { CandidateDecisionProfile } from '../../shared/workPreferences';
import { countryDemands, hasWorkRightFacts, workRightProblem } from './vacancyWorkRight';

type Facts = Pick<CandidateDecisionProfile, 'citizenship' | 'workRights'>;
const facts = (citizenship: readonly string[] = [], authorized: readonly string[] = [], needsVisa: readonly string[] = []): Facts => ({
  citizenship,
  workRights: [
    ...authorized.map((country) => ({ country, status: 'authorized' as const })),
    ...needsVisa.map((country) => ({ country, status: 'needs_visa' as const })),
  ],
});
const NONE = facts();
const onsite = (location: string | undefined, description = 'Lead the team.') => ({ location, isRemote: false, description });
const remote = (description: string, location = 'Remote') => ({ location, isRemote: true, description });

const areas = (text: string) => countryDemands(text).flatMap((demand) => demand.areas);

describe('B922: страна, которую называет текст вакансии', () => {
  it.each([
    ['Remote (U.S.-based)', 'US'],
    ['Location: Remote (U.S.-based) Commitment: Full-time', 'US'],
    ['Remote, US-based', 'US'],
    ['This role is for US-based candidates.', 'US'],
    ['You must be UK-based.', 'GB'],
    ['This role is US-based.', 'US'],
    ['The position is U.S.-based and fully remote.', 'US'],
    ['You must be a resident of Poland.', 'PL'],
    ['Must be a legal resident of Canada', 'CA'],
    ['Candidates must reside in one of the following states: CA, NY, TX.', 'US'],
    ['You must live in one of these states: Ohio, Texas.', 'US'],
    ['US only', 'US'],
    ['Remote (US only)', 'US'],
    ['Open to U.S. residents only.', 'US'],
    ['You must be authorized to work in the United States.', 'US'],
    ['Candidates must be authorized to work lawfully in the United States.', 'US'],
    ['Must be legally authorised to work in the UK', 'GB'],
    ['Applicants need the right to work in Germany.', 'DE'],
    ['Eligible to work in the EU', 'EU'],
    ['Valid U.S. work authorization is required.', 'US'],
    ['Requires a valid UK work permit', 'GB'],
    ['Candidates must reside in the United States.', 'US'],
    ['Must be located in Canada', 'CA'],
    ['You must live within the UK', 'GB'],
    ['must be physically located in the U.S.', 'US'],
    ['Must be a U.S. citizen.', 'US'],
    ['Требуется право на работу в ЕС', 'EU'],
    ['Нужно разрешение на работу в Германии', 'DE'],
    ['Только для граждан Казахстана', 'KZ'],
    ['Гражданство РФ обязательно', 'RU'],
    ['Находиться на территории РФ', 'RU'],
  ])('%s → %s', (text, area) => {
    expect(areas(text)).toContain(area);
  });

  it.each([
    'We are a US company.',
    'Our company is US-based.',
    'You will report on one of the following states: open, closed.',
    'We are a US-based company with a global team.',
    'A remote-first, U.S.-based startup.',
    'You will work with clients in the US.',
    'Our clients are located in the US and Canada.',
    'Support US-based customers and partners.',
    'Remote team serving US-based clients.',
    'We have offices in Germany and the UK.',
    'Join us only if you like challenges.',
    '401(k) for US only employees',
    'Experience with the US market is a plus.',
    'Investors from the United States.',
    'Компания из США, клиенты в Германии.',
    'Работаем на рынке Казахстана.',
  ])('страну не требует: %s', (text) => {
    expect(countryDemands(text)).toEqual([]);
  });
});

describe('B922: право на работу кандидата', () => {
  it.each([
    ['ОАЭ на месте, данных нет', onsite('Abu Dhabi, United Arab Emirates'), NONE, 'unknown'],
    ['ОАЭ на месте, гражданство РФ', onsite('Dubai'), facts(['РФ']), 'unknown'],
    ['ОАЭ на месте, сказал, что нужна виза', onsite('Dubai'), facts([], [], ['AE']), 'missing'],
    ['ОАЭ на месте, право указано', onsite('Dubai'), facts([], ['AE']), null],
    ['Германия, право в ЕС', onsite('Berlin, Germany'), facts([], ['EU']), null],
    ['Германия, право в ЕС, но нужна виза именно туда', onsite('Berlin, Germany'), facts([], ['EU'], ['DE']), 'missing'],
    ['Беларусь, данных нет', onsite('Барановичи'), NONE, 'unknown'],
    ['Казахстан, гражданин Казахстана', onsite('Алматы, Казахстан'), facts(['Казахстан']), null],
    ['место не названо', onsite(undefined), facts(['РФ']), 'unknown'],
    ['удалённо из любой страны', remote('Work with a global team.'), NONE, null],
    ['удалённо, U.S.-based', remote('Location: Remote (U.S.-based)'), NONE, 'unknown'],
    ['удалённо, U.S.-based, право есть', remote('Location: Remote (U.S.-based)'), facts([], ['US']), null],
    ['удалённо, страна в месте', remote('Lead the team.', 'Germany (Remote)'), facts(['Россия']), 'unknown'],
    ['удалённо EMEA, гражданин РФ', remote('Lead the team.', 'Remote, EMEA'), facts(['Россия']), null],
    ['удалённо EMEA, данных нет', remote('Lead the team.', 'Remote, EMEA'), NONE, 'unknown'],
    ['удалённо ЕС, гражданин РФ', remote('Lead the team.', 'Remote, EU'), facts(['Россия']), 'unknown'],
    ['удалённо из США или Канады, право в Канаде', remote('Must be authorized to work in the US or Canada.'), facts([], ['CA']), null],
    ['на месте в Берлине, но нужно право в США', onsite('Berlin, Germany', 'Must be authorized to work in the United States.'), facts([], ['DE']), 'unknown'],
    ['нужно право на работу, страна не названа', remote('You must be legally authorized to work without sponsorship.'), NONE, 'unknown'],
    ['право там, где живёт кандидат', remote('You must be authorized to work in your country of residence.'), NONE, null],
    ['только граждане США, есть лишь право на работу', remote('Must be a U.S. citizen.'), facts([], ['US']), 'unknown'],
    ['граждане США или право на работу', remote('Must be a U.S. citizen or permanent resident.'), facts([], ['US']), null],
  ])('%s', (_name, vacancy, profile, expected) => {
    expect(workRightProblem(vacancy, profile)).toBe(expected);
  });
});

describe('B922: вакансии в России', () => {
  it.each([
    ['данных нет', onsite('Москва'), NONE, null],
    ['малый город с областью в скобках', onsite('Селятино (Московская область)'), NONE, null],
    ['город не из общего словаря', onsite('Севастополь'), NONE, null],
    ['он же удалённо', remote('Руководить командой.', 'Севастополь'), NONE, null],
    ['область', onsite('Свердловская область'), NONE, null],
    ['край', onsite('Краснодарский край'), NONE, null],
    ['республика', onsite('Татарстан'), NONE, null],
    ['посёлка нет в справочнике, зарплата в рублях', { ...onsite('Мурино'), currency: 'RUR' }, NONE, null],
    ['посёлка нет в справочнике, зарплата в тенге', { ...onsite('Косшы'), currency: 'KZT' }, NONE, 'unknown'],
    ['область другой страны', onsite('Минская область'), NONE, 'unknown'],
    ['город-тёзка в США, штат кодом', onsite('St. Petersburg, FL'), NONE, 'unknown'],
    ['город-тёзка в США, штат словом', onsite('Saint Petersburg, Florida'), NONE, 'unknown'],
    ['Moscow, ID', onsite('Moscow, ID'), NONE, 'unknown'],
    ['Moscow, Idaho', onsite('Moscow, Idaho, United States'), NONE, 'unknown'],
    ['Москва латиницей', onsite('Moscow, Russia'), NONE, null],
    ['Петербург латиницей', onsite('Saint Petersburg'), NONE, null],
    ['удалённо из России, данных нет', remote('Работа из любой точки России.', 'Россия'), NONE, null],
    ['гражданин Казахстана, гражданства не требуют', onsite('Казань'), facts(['Казахстан']), null],
    ['сказал, что нужна виза', onsite('Москва'), facts([], [], ['RU']), 'missing'],
    ['требуют гражданство РФ, данных нет', onsite('Москва', 'Гражданство РФ обязательно'), NONE, null],
    ['требуют гражданство РФ, гражданство другое', onsite('Москва', 'Гражданство РФ обязательно'), facts(['Казахстан']), 'missing'],
    ['требуют гражданство РФ, оно есть', onsite('Москва', 'Гражданство РФ обязательно'), facts(['РФ']), null],
    ['требуют гражданство РФ, есть второе', onsite('Москва', 'Гражданство РФ обязательно'), facts(['Казахстан', 'Россия']), null],
  ])('%s', (_name, vacancy, profile, expected) => {
    expect(workRightProblem(vacancy, profile)).toBe(expected);
  });
});

describe('B922: страна в названии удалённой вакансии', () => {
  const titled = (title: string, isRemote = true) => ({
    title, location: isRemote ? 'Remote' : 'Москва', isRemote, remoteScope: isRemote ? 'global' : undefined, description: 'Lead the team.',
  });

  it.each([
    'AI Solutions Director - Canada',
    'Practice Director, Data & AI - Remote US Only',
    'Head of Engineering (US)',
    'Head of Engineering, United Kingdom',
    'Senior Director of Engineering (AI-First) Remote — Full-time Remote US',
    'Head of AI | USA/Canada',
    'Head of Support US only',
    'Head of Data (Remote, Germany)',
    'VP of Sales – United Arab Emirates or Saudi Arabia',
    'Технический директор (удалённо, Казахстан)',
  ])('держит без права там работать: %s', (title) => {
    expect(workRightProblem(titled(title), facts(['Россия']))).toBe('unknown');
  });

  it.each([
    'Head of Engineering',
    'Head of Customer Support CIS',
    'Head of Customer Success, Global',
    'Технический директор (Россия)',
    'Head of Engineering (UpNext)',
    'Director, Business Development – South Korea and ASEAN Government & Defence',
    'VP, US Market Expansion',
    'Менеджер по ВЭД (Китай)',
    'Менеджер по продажам - Казахстан',
    'Director, Customer Success - Europe',
  ])('не держит гражданина России: %s', (title) => {
    expect(workRightProblem(titled(title), facts(['Россия']))).toBeNull();
  });

  it('право в названной стране указано — отклик уходит', () => {
    expect(workRightProblem(titled('AI Solutions Director - Canada'), facts([], ['CA']))).toBeNull();
    expect(workRightProblem(titled('AI Solutions Director - Canada'), facts([], [], ['CA']))).toBe('missing');
  });

  it('в названии нужно гражданство: права на работу мало', () => {
    expect(workRightProblem(titled('Engineer - US citizens only'), facts(['Россия'], ['US']))).toBe('missing');
  });

  it('у работы на месте страна в названии — рынок, решает место', () => {
    expect(workRightProblem(titled('Директор по развитию (Казахстан)', false), NONE)).toBeNull();
  });
});

describe('B922: указал ли кандидат, где может работать', () => {
  it('считается только то, что он назвал сам', () => {
    expect(hasWorkRightFacts(null)).toBe(false);
    expect(hasWorkRightFacts(NONE)).toBe(false);
    expect(hasWorkRightFacts(facts([], [], ['US']))).toBe(false);
    expect(hasWorkRightFacts(facts(['РФ']))).toBe(true);
    expect(hasWorkRightFacts(facts([], ['AE']))).toBe(true);
  });
});
