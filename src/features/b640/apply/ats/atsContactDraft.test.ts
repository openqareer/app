import { describe, expect, it } from 'vitest';
import { contactDraft } from './atsContactDraft';
import type { AtsField } from './atsFormTypes';
import { questionIdOf } from './atsQuestions';

const field = (label: string): AtsField => ({
  key: `id:${label}`,
  label,
  kind: 'text',
  role: null,
  required: true,
  options: [],
  accept: null,
  link: null,
});

describe('B922: что автоотклик ставит в форму сам', () => {
  it('контакты и LinkedIn из профиля; страну, сайт и вопросы оставляет кандидату', () => {
    const [name, linkedin, ...others] = ['Full name', 'LinkedIn URL', 'Country', 'Website', 'Why us?'].map(field);
    const facts = { fullName: 'Марина', linkedin: 'https://linkedin.com/in/m', country: 'Россия', website: 'https://m.test' };
    expect(contactDraft([name!, linkedin!, ...others], facts)).toEqual({
      [questionIdOf(name!)]: 'Марина',
      [questionIdOf(linkedin!)]: 'https://linkedin.com/in/m',
    });
  });
});
