import { describe, expect, it } from 'vitest';
import { hhResumeVisibilities } from './hhResumeVisibility';

const card = (id: string, inside: string) =>
  `<div data-qa="resume"><a data-qa="resume-card-link-${id}" href="/resume/${id}?from=profile"><div data-qa="title-header">CIO</div>${inside}</a></div>`;

describe('видимость резюме в списке hh.ru (B982)', () => {
  it.each([
    ['скрыто', '<div data-qa="title-description title-description_changeVisibility"><span>Скрыто от всех кроме меня</span></div>', 'hidden'],
    ['прежняя подпись', '<div>Не видно никому</div>', 'hidden'],
    ['видно всем', '<div>Видно всем работодателям.</div>', 'visible'],
    ['доход и формат работы', '<div data-qa="title-description"><span>Уровень дохода не указан • Гибрид</span></div>', 'visible'],
    ['другое ограничение', '<div data-qa="title-description title-description_changeVisibility"><span>Видно по ссылке</span></div>', undefined],
    ['карточка без описания', '', undefined],
  ])('%s', (_name, inside, expected) => {
    expect(hhResumeVisibilities(`<main>${card('abc123', inside)}</main>`).get('abc123')).toBe(expected);
  });
});
