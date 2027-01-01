import { describe, expect, it } from 'vitest';
import type { ResumeDocument } from '../../../resume/resumeTypes';
import { factsOf } from './atsFacts';
import { identityOf } from './atsIdentity';
import { planForm } from './atsFieldPlan';
import { atsFormInput } from './atsQuestions';
import type { AtsField } from './atsFormTypes';

const said = (value: string) => ({ value }) as never;
const job = (title: string, employer: string, start: string, current = false) =>
  ({
    title: said(title),
    employer: said(employer),
    startDate: said(start),
    current: said(current as never),
  }) as never;
const school = (institution: string, qualification: string, end: string) =>
  ({
    institution: said(institution),
    qualification: said(qualification),
    startDate: null,
    endDate: said(end),
  }) as never;

const facts = factsOf({
  contact: { fullName: 'Ann Lee', links: [] },
  experience: [job('Analyst', 'Old Co', '2015-02'), job('Director', 'New Co', '2021-03', true)],
  education: [
    school('First School', 'Bachelor of Science', '2008'),
    school('Top University', 'Master of Science in Economics', '2012'),
  ],
} as unknown as ResumeDocument);

const field = (
  section: 'work' | 'education',
  name: string,
  more: Partial<AtsField> = {},
): AtsField => ({
  key: `id:jobPostingApplication_${section}History_0_x`,
  label: `${section === 'work' ? 'Employment' : 'Education'} History: ${name}`,
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
  ...more,
});
const value = (one: AtsField) => identityOf(one, [one], facts);

describe('B1012: работа и учёба из профиля', () => {
  it('берутся последнее место работы и последняя учёба', () => {
    expect(value(field('work', 'Position Title'))).toBe('Director');
    expect(value(field('work', 'Employer Name'))).toBe('New Co');
    expect(value(field('education', 'School'))).toBe('Top University');
    expect(value(field('education', 'Degree'))).toBe('Master of Science in Economics');
  });

  it('степень из списка — по уровню, а без подходящего пункта спрашивается', () => {
    const degree = (labels: string[]) =>
      field('education', 'Degree', {
        kind: 'combobox',
        options: labels.map((label) => ({ value: label, label })),
      });
    expect(value(degree(["Bachelor's Degree", "Master's Degree"]))).toBe("Master's Degree");
    expect(value(degree(['High School', 'Other']))).toBeUndefined();
  });

  it.each([
    ['MM/YYYY', '03/2021'],
    ['YYYY-MM', '2021-03'],
    ['MMM YYYY', 'Mar 2021'],
    ['MM/DD/YYYY', undefined],
    ['Select date', undefined],
  ])('дата в формате поля %s, день не придумывается', (placeholder, expected) => {
    expect(value(field('work', 'Start Date', { placeholder }))).toBe(expected);
  });

  it('чего в профиле нет — спрашивается: год начала учёбы и второе место', () => {
    expect(value(field('education', 'Start Date', { placeholder: 'YYYY' }))).toBeUndefined();
    const second = {
      ...field('work', 'Employer Name'),
      key: 'id:jobPostingApplication_workHistory_1_x',
    };
    expect(value(second)).toBeUndefined();
  });

  const of = (experience: unknown[], education: unknown[]) =>
    factsOf({ contact: { links: [] }, experience, education } as unknown as ResumeDocument);

  it('курс позже диплома не заменяет степень; без степени о ней спрашивают', () => {
    const course = school('GeekBrains', 'Professional Program', '2023');
    const degree = school('Institute', 'Bachelor of Engineering', '2010');
    expect(of([], [course, degree])).toMatchObject({
      school: 'Institute',
      degree: 'Bachelor of Engineering',
    });
    const only = of([], [course]);
    expect([only.school, only.degree, only.schoolStart]).toEqual([undefined, undefined, undefined]);
  });

  it.each(['Certified Scrum Master', 'Master class in negotiation', 'Web Master courses'])(
    'курс «%s» — не магистратура: об учёбе спрашивают',
    (course) => {
      expect(of([], [school('Courses', course, '2023')]).degree).toBeUndefined();
    },
  );

  it.each([
    'Master of Science',
    "Master's Degree",
    'Masters degree in Finance',
    'Master',
    'M.Sc. in Physics',
    'M.A. History',
    'MBA',
    'Магистр экономики',
  ])('«%s» — магистратура', (title) => {
    expect(of([], [school('University', title, '2012')]).degree).toBe(title);
  });

  it('из двух текущих мест берётся начатое позже, в любом порядке', () => {
    const later = job('Founder', 'Later Co', '2026-07', true);
    const earlier = job('Director', 'Earlier Co', '2025-11', true);
    for (const list of [
      [later, earlier],
      [earlier, later],
    ])
      expect(of(list, []).employer).toBe('Later Co');
  });

  it('ставится в форму само, а не спрашивается', () => {
    const fields = [
      field('work', 'Position Title'),
      field('work', 'Employer Name'),
      field('work', 'Start Date', { placeholder: 'MM/YYYY' }),
      field('education', 'School'),
      field('education', 'Degree'),
    ].map((one, at) => ({ ...one, key: one.key.replace('_x', `_${at}`) }));
    const plan = planForm(
      fields,
      { ...facts, answers: {} },
      { host: 'h', mandateAccepted: true, now: new Date('2027-01-01') },
    );
    expect(plan.questions).toEqual([]);
    expect(plan.entries.map((entry) => entry.value)).toEqual([
      'Director',
      'New Co',
      '03/2021',
      'Top University',
      'Master of Science in Economics',
    ]);
  });

  it('поле даты спрашивается датой, а ответ не в виде ГГГГ-ММ-ДД спрашивается снова', () => {
    const start = field('education', 'Start Date', { kind: 'date' });
    const asked = atsFormInput('https://jobs.example.com/1', [start], facts);
    expect(asked.questions[0]).toMatchObject({ kind: 'text', singleLine: true, date: true });
    const plan = (answer: string) =>
      planForm(
        [start],
        { ...facts, answers: { [start.key]: answer } },
        { host: 'h', mandateAccepted: true, now: new Date('2027-01-01') },
      );
    expect(plan('2005-09-01').entries.map((entry) => entry.value)).toEqual(['2005-09-01']);
    expect(plan('09/01/2005').entries).toEqual([]);
    expect(plan('09/01/2005').questions).toHaveLength(1);
  });
});
