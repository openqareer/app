import { describe, expect, it } from 'vitest';
import type { HhResumeSections, HhResumeSnapshot, HhResumeVisibility } from '../../shared/hhCandidateSession';
import { confirmedHhResumeIds, hhConfirmationState, hhResumeMark, profileExperienceMark } from './hhResumeConfirmation';
import type { ResumeExperience } from './resumeStudioTypes';

const KEY = Buffer.alloc(32, 3);
const place = (employer: string, text: string) => ({ employer, title: 'CTO', period: '2020 — 2022', text });
const SECTIONS: HhResumeSections = {
  title: 'CTO', about: 'Веду платформу', skills: ['Go', 'SQL'], placesComplete: true,
  places: [place('Ромашка', 'Запустил сервис\nСократил расходы на 40 %'), place('Василёк', 'Собрал команду')],
};
const snapshotOf = (sections?: HhResumeSections, visibility: HhResumeVisibility = 'visible'): HhResumeSnapshot => ({
  resumes: [{ id: 'a', title: 'CTO' }], selected: { id: 'a', title: 'CTO', text: 'т', visibility, ...(sections ? { sections } : {}) }, readAt: '2026-12-25T10:00:00.000Z',
});
const confirmation = { resumeId: 'a', textMark: hhResumeMark(KEY, SECTIONS, false), experienceMark: 'exp', confirmedAt: '2026-12-25T10:00:00.000Z' };
const stateOf = (sections: HhResumeSections | undefined, experience = 'exp', confirmations = [confirmation]) =>
  hhConfirmationState({ key: KEY, snapshot: snapshotOf(sections), confirmations, experienceMark: () => experience }, 'a');

const said = <T extends string | boolean>(value: T) => ({ value, memoryId: 'm', sourceMessageIds: [], reviewFlags: [] });
const job = (over: Partial<ResumeExperience> = {}): ResumeExperience => ({
  id: 'e1', title: said('CTO'), employer: said('Ромашка'), location: said('Москва'), startDate: said('2020-01'), endDate: null,
  current: said(true), description: null, bullets: [said('Сократил расходы на 40 %'), said('Собрал команду')], ...over,
});
const markOf = (...jobs: ResumeExperience[]) => profileExperienceMark(KEY, jobs);

describe('B982: подтверждение резюме hh.ru', () => {
  it('пробелы и порядок навыков, мест и строк подтверждение не снимают', () => {
    expect(stateOf({
      ...SECTIONS, skills: ['SQL', ' Go '],
      places: [place('Василёк ', 'Собрал  команду'), place('Ромашка', 'Сократил расходы на 40\u00a0%\n\nЗапустил сервис')],
    })).toBe('confirmed');
  });

  it.each([
    ['число', { ...SECTIONS, places: [place('Ромашка', 'Запустил сервис\nСократил расходы на 80 %'), SECTIONS.places[1]!] }],
    ['«О себе»', { ...SECTIONS, about: 'Веду продукт' }],
    ['заголовок', { ...SECTIONS, title: 'CIO' }],
  ])('в резюме изменилось: %s — подтверждение снято', (_name, sections) => {
    expect(stateOf(sections)).toBe('changed');
  });

  it('текст не прочитан или виден не весь — подтверждать нечего', () => {
    expect(stateOf(undefined)).toBe('unread');
    expect(stateOf({ ...SECTIONS, places: [] })).toBe('unread');
    expect(stateOf({ ...SECTIONS, placesComplete: false })).toBe('unread');
  });

  it('скрыли после подтверждения — подтвердить заново; подтверждённое скрытым не блокируется', () => {
    const of = (visibility: HhResumeVisibility | undefined, wasHidden: boolean) =>
      hhConfirmationState({
        key: KEY, snapshot: { ...snapshotOf(SECTIONS), selected: { ...snapshotOf(SECTIONS).selected!, visibility } },
        confirmations: [{ ...confirmation, textMark: hhResumeMark(KEY, SECTIONS, wasHidden) }], experienceMark: () => 'exp',
      }, 'a');
    expect(of('hidden', false)).toBe('changed');
    expect(of('hidden', true)).toBe('confirmed');
    expect(of('visible', true)).toBe('confirmed');
    expect(of(undefined, false)).toBe('unread');
  });

  it('без подтверждения не берётся ни одно резюме, даже единственное', () => {
    expect(stateOf(SECTIONS, 'exp', [])).toBe('unconfirmed');
    const input = { key: KEY, snapshot: snapshotOf(SECTIONS), experienceMark: () => 'exp' };
    expect([...confirmedHhResumeIds({ ...input, confirmations: [] })]).toEqual([]);
    expect([...confirmedHhResumeIds({ ...input, confirmations: [confirmation] })]).toEqual(['a']);
  });

  it('опыт в профиле изменился — подтверждение снято; порядок мест и город не в счёт', () => {
    expect(stateOf(SECTIONS, 'другой')).toBe('changed');
    const second = job({ id: 'e2', employer: said('Василёк') });
    expect(markOf(second, job())).toBe(markOf(job({ location: said('Казань') }), second));
    expect(markOf(job({ bullets: [said('Собрал команду'), said('Сократил расходы на 40 %')] }))).toBe(markOf(job()));
    for (const over of [
      { employer: said('Лютик') }, { title: said('CIO') }, { startDate: said('2021-01') }, { endDate: said('2024-01') },
      { bullets: [said('Сократил расходы на 80 %'), said('Собрал команду')] },
    ]) expect(markOf(job(over))).not.toBe(markOf(job()));
  });
});
