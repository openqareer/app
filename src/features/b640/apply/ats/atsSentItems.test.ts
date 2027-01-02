import { expect, it } from 'vitest';
import type { AtsField } from './atsFormTypes';
import { askedFields, questionIdOf } from './atsQuestions';
import { sentItems } from './atsSentItems';

const field = (key: string, label: string, more: Partial<AtsField> = {}): AtsField => ({
  key,
  label,
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
  ...more,
});
const options = [
  { value: '1', label: 'Female' },
  { value: '2', label: 'Prefer not to say' },
];

it('видно всё, что встанет в форму: контакты, ответы и согласия; про пол только выбранное кандидатом', () => {
  const email = field('id:email', 'Email');
  const visa = field('id:visa', 'Visa?', {
    kind: 'select',
    options: [{ value: '7', label: 'No' }],
  });
  const gender = field('id:g', 'Gender', { kind: 'select', options, required: false });
  const noDecline = field('id:r', 'Race', {
    kind: 'select',
    options: options.slice(0, 1),
    required: false,
  });
  const gdpr = field('id:gdpr', 'I consent to the processing of my personal data', {
    kind: 'checkbox',
  });
  const resume = field('id:cv', 'Resume', { kind: 'file' });
  const letter = field('id:cl', 'Cover letter', { kind: 'textarea' });
  const draft = { [questionIdOf(email)]: 'm@example.com', [questionIdOf(visa)]: 'No' };
  const items = sentItems(
    [email, visa, gender, noDecline, gdpr, resume, letter],
    draft,
    'jobs.lever.co',
  );
  expect(items.map(({ question, answer }) => [question, answer])).toEqual([
    ['Email', 'm@example.com'],
    ['Visa?', 'No'],
    ['I consent to the processing of my personal data', 'Да'],
  ]);
});

it('про пол показан ответ, который кандидат выбрал сам, и его отказ тоже', () => {
  const gender = field('id:g', 'Gender', { kind: 'select', options });
  const items = sentItems(
    [gender],
    { [questionIdOf(gender)]: 'Prefer not to say' },
    'jobs.lever.co',
  );
  expect(items.map(({ question, answer }) => [question, answer])).toEqual([
    ['Gender', 'Prefer not to say'],
  ]);
});

it('составная галочка становится вопросом', () => {
  const mixed = field('id:m', 'I accept the privacy policy and newsletter', { kind: 'checkbox' });
  expect(askedFields([mixed])).toEqual([mixed]);
  expect(sentItems([mixed], {}, 'jobs.lever.co')).toEqual([]);
});
