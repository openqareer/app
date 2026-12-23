import { describe, expect, it } from 'vitest';
import { EMPTY_RESUME_DRAFT, type ResumeDraft } from '../server/domain/resumeDraft';
import { discrepanciesOf, totalsOf } from './profileFactsCensus';

const draft = {
  ...EMPTY_RESUME_DRAFT,
  experience: [
    {
      id: 'n',
      chronologyMemoryId: 'now',
      employer: 'Север',
      current: true,
      bulletMemoryIds: ['b'],
    },
  ],
} as ResumeDraft;
const record = (id: string, employer: string) => ({
  id,
  statement: `Место работы\nДолжность: Кладовщик\nРаботодатель: ${employer}`,
});

describe('перепись расхождений памяти с профилем', () => {
  it('отличает удалённое место от прежней редакции и считает его строки', () => {
    const facts = [
      record('now', 'Север'),
      record('old', 'Север'),
      record('gone', 'Чужой завод'),
      { id: 'edu', statement: 'Образование\nКвалификация: MBA' },
      { id: 'b', statement: 'Обучил 4 новичков.' },
      { id: 'lost', statement: 'Сократил ошибки.' },
      { id: 'chat', statement: 'Люблю порядок.' },
    ];
    const found = discrepanciesOf(draft, facts, new Set(['lost', 'b']));
    expect(found).toEqual({ places: 2, otherRecords: 1, absentEmployers: 1, orphanLines: 1 });
    expect(totalsOf([found, discrepanciesOf(draft, [], new Set())])).toEqual({
      ...found,
      profiles: 2,
      candidates: 1,
    });
  });
});
