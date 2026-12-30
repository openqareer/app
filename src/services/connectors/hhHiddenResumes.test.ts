import { describe, expect, it } from 'vitest';
import { hiddenHhResumesListed } from './hhHiddenResumes';

const card = (id: string, inside: string) =>
  `<div data-qa="resume"><a data-qa="resume-card-link-${id}" href="/resume/${id}?from=profile"><div data-qa="title-header">CIO</div>${inside}</a></div>`;

describe('скрытые резюме в списке hh.ru (B982)', () => {
  it('скрытым названо только то, о чём список говорит прямо', () => {
    const html = [
      card('hid1', '<div data-qa="title-description title-description_changeVisibility"><span>Скрыто от всех кроме меня</span></div>'),
      card('hid2', '<div>Не видно никому</div>'),
      card('all1', '<div>Видно всем работодателям.</div>'),
      card('pay1', '<div data-qa="title-description"><span>Уровень дохода не указан • Гибрид</span></div>'),
      card('link1', '<div data-qa="title-description title-description_changeVisibility"><span>Видно по ссылке</span></div>'),
    ].join('');
    expect([...hiddenHhResumesListed(`<main>${html}</main>`)]).toEqual(['hid1', 'hid2']);
  });
});
