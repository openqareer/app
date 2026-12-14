import { describe, expect, it } from 'vitest';
import type { ResumeStudioView } from '../../resume/resumeTypes';
import { chosenLanguages, languagesToSave, withRoleLanguages } from './roleLanguages';

const view = {
  draft: {
    languages: [
      { id: '1', name: 'Русский' },
      { id: '2', name: 'Английский' },
    ],
  },
} as unknown as ResumeStudioView;
const names = (next: ResumeStudioView) => next.draft?.languages?.map((item) => item.name);

describe('B854: языки резюме под роль', () => {
  it('без своего списка — языки профиля', () => {
    expect(chosenLanguages([], 'CTO')).toBeNull();
    expect(withRoleLanguages(view, null)).toBe(view);
  });

  it('свой список роли оставляет только отмеченные, профиль не меняется', () => {
    const chosen = chosenLanguages([{ title: 'CTO', languages: ['Русский'] }], 'CTO');
    expect(names(withRoleLanguages(view, chosen))).toEqual(['Русский']);
    expect(names(view)).toHaveLength(2);
  });

  it('если отмеченных языков в профиле не осталось — языки профиля', () => {
    expect(withRoleLanguages(view, ['Немецкий'])).toBe(view);
  });

  it('отмечены все — список сбрасывается до «как в профиле»', () => {
    expect(languagesToSave(['Русский', 'Английский'], ['Английский', 'Русский'])).toBeNull();
    expect(languagesToSave(['Русский', 'Английский'], ['Английский'])).toEqual(['Английский']);
  });
});
