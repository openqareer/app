import { describe, expect, it } from 'vitest';
import type { ResumeDraft, ResumeEducationInput } from './resumeDraft';
import {
  applyHumanDecisions,
  textDigest,
  type DecisionContext,
  type KnownFact,
  type PlannedEntry,
} from './resumeDecidedFacts';

const UNIVERSITY = 'Северный технический университет, судостроение, 2014';
const HUMAN_TEXT = 'Северный технический университет, кафедра судостроения, красный диплом, 2014';

const education = (id: string): ResumeEducationInput => ({
  id,
  evidenceMemoryId: id,
  institution: 'Университет',
});
const draftOf = (...ids: string[]): ResumeDraft => ({
  candidate: {},
  experience: [],
  education: ids.map(education),
  languages: [],
});
const entry = (memoryId: string, statement: string): PlannedEntry => ({
  memoryId,
  domain: 'other',
  statement,
});

interface ContextOptions extends Partial<Omit<DecisionContext, 'facts'>> {
  readonly facts?: Record<string, KnownFact>;
}

const context = ({ facts = {}, ...over }: ContextOptions): DecisionContext => ({
  previous: draftOf('old-edu'),
  facts: new Map(Object.entries(facts)),
  rejectedDigests: new Set(),
  earlierDigests: new Map(),
  keepAbsent: true,
  ...over,
});

const known = (statement: string, status: string): KnownFact => ({
  domain: 'other',
  statement,
  status,
});

describe('B811: решения человека в новом чтении файла', () => {
  it('исправленная запись остаётся человеку, а то же образование из нового чтения не добавляется рядом', () => {
    const result = applyHumanDecisions(
      { entries: [entry('new-edu', UNIVERSITY)], draft: draftOf('new-edu') },
      context({
        facts: { 'old-edu': known(HUMAN_TEXT, 'corrected') },
        earlierDigests: new Map([['old-edu', new Set([textDigest(UNIVERSITY)])]]),
      }),
    );
    expect(result.draft.education.map((item) => item.evidenceMemoryId)).toEqual(['old-edu']);
    expect(result.entries).toEqual([]);
  });

  it('подтверждённая запись с тем же текстом остаётся как есть: факт переиспользует сама запись', () => {
    const result = applyHumanDecisions(
      { entries: [entry('new-edu', UNIVERSITY)], draft: draftOf('new-edu') },
      context({ facts: { 'old-edu': known(UNIVERSITY, 'confirmed') } }),
    );
    expect(result.draft.education.map((item) => item.evidenceMemoryId)).toEqual(['new-edu']);
    expect(result.entries).toHaveLength(1);
  });

  it.each([
    ['30+ проектов', '30 проектов'],
    ['CompTIA A+', 'CompTIA A'],
  ])('B960: «%s» и «%s» из нового чтения — одна запись', (before, after) => {
    const result = applyHumanDecisions(
      { entries: [entry('new-edu', after)], draft: draftOf('new-edu') },
      context({ facts: { 'old-edu': known(before, 'confirmed') } }),
    );
    expect(result.draft.education).toHaveLength(1);
  });

  it('подтверждённое, которого уточнение не назвало, остаётся; у обычной загрузки файла его нет', () => {
    const plan = {
      entries: [entry('new-other', 'Другой университет, 1999')],
      draft: draftOf('new-other'),
    };
    const facts = { 'old-edu': known(UNIVERSITY, 'confirmed') };

    const refined = applyHumanDecisions(plan, context({ facts, keepAbsent: true }));
    expect(refined.draft.education.map((item) => item.evidenceMemoryId)).toEqual([
      'new-other',
      'old-edu',
    ]);

    const replaced = applyHumanDecisions(plan, context({ facts, keepAbsent: false }));
    expect(replaced.draft.education.map((item) => item.evidenceMemoryId)).toEqual(['new-other']);
  });

  it('непроверенная запись прежнего чтения заменяется новой, как раньше', () => {
    const result = applyHumanDecisions(
      { entries: [entry('new-edu', UNIVERSITY)], draft: draftOf('new-edu') },
      context({ facts: { 'old-edu': known(UNIVERSITY, 'proposed') } }),
    );
    expect(result.draft.education.map((item) => item.evidenceMemoryId)).toEqual(['new-edu']);
  });

  it('отклонённое человеком не возвращается: ни факт, ни запись черновика', () => {
    const result = applyHumanDecisions(
      {
        entries: [entry('new-edu', UNIVERSITY), entry('new-two', 'Второй университет, 2016')],
        draft: draftOf('new-edu', 'new-two'),
      },
      context({ previous: undefined, rejectedDigests: new Set([textDigest(UNIVERSITY)]) }),
    );
    expect(result.entries.map((item) => item.memoryId)).toEqual(['new-two']);
    expect(result.draft.education.map((item) => item.evidenceMemoryId)).toEqual(['new-two']);
  });

  it('два разных диплома одного вуза с разным годом не сливаются в один', () => {
    const second = 'Северный технический университет, магистратура, 2016';
    const result = applyHumanDecisions(
      {
        entries: [entry('new-a', UNIVERSITY), entry('new-b', second)],
        draft: draftOf('new-a', 'new-b'),
      },
      context({ facts: { 'old-edu': known(UNIVERSITY, 'confirmed') } }),
    );
    expect(result.draft.education).toHaveLength(2);
  });

  it('вуз, названный короче подтверждённой записи, не двоится', () => {
    const longer = 'Северный технический университет, судостроение, красный диплом, 2014';
    const result = applyHumanDecisions(
      { entries: [entry('new-edu', UNIVERSITY)], draft: draftOf('new-edu') },
      context({ facts: { 'old-edu': known(longer, 'confirmed') } }),
    );
    expect(result.draft.education.map((item) => item.evidenceMemoryId)).toEqual(['old-edu']);
  });

  it('язык с другим уровнем в новом чтении остаётся с уровнем, который подтвердил человек', () => {
    const language = (id: string) => ({ id, evidenceMemoryId: id, name: 'Английский' });
    const draftWith = (id: string): ResumeDraft => ({
      candidate: {},
      experience: [],
      education: [],
      languages: [language(id)],
    });
    const result = applyHumanDecisions(
      { entries: [entry('new-lang', 'Английский — C1')], draft: draftWith('new-lang') },
      context({
        previous: draftWith('old-lang'),
        facts: { 'old-lang': known('Английский — B2', 'confirmed') },
      }),
    );
    expect(result.draft.languages.map((item) => item.evidenceMemoryId)).toEqual(['old-lang']);
    expect(result.entries).toEqual([]);
  });
});

describe('B845: загрузка файла поверх места, сохранённого перевёрнутым', () => {
  const PARSED = 'Lead a delivery organisation of 45 people.';
  const EDITED = 'Lead a delivery organisation of 45 people and own its budget.';
  const place = (id: string, title: string, employer: string, startDate = '2021-03') => ({
    id: `${id}-exp`,
    chronologyMemoryId: `${id}-chr`,
    title,
    employer,
    location: 'London',
    startDate,
    current: true,
    bulletMemoryIds: [`${id}-resp`],
  });
  const fresh = place('new', 'Head of Delivery', 'Northwind Software');
  const plan = {
    entries: [
      entry('new-chr', 'Head of Delivery — Northwind Software, 2021-03'),
      entry('new-resp', PARSED),
    ],
    draft: { candidate: {}, experience: [fresh], education: [], languages: [] },
  };
  const upload = (old: ReturnType<typeof place>, facts: Record<string, KnownFact>) =>
    applyHumanDecisions(
      plan,
      context({
        previous: { candidate: {}, experience: [old], education: [], languages: [] },
        facts,
        earlierDigests: new Map([['old-resp', new Set([textDigest(PARSED)])]]),
        keepAbsent: false,
      }),
    );
  const edited = { 'old-resp': known(EDITED, 'corrected') };

  it.each([
    ['город остался в должности', place('old', 'Northwind Software, London', 'Head of Delivery')],
    ['пара просто наоборот', place('old', 'Northwind Software', 'Head of Delivery')],
    ['должность записана дважды', place('old', 'Head of Delivery', 'Head of Delivery')],
  ])('правленый человеком пункт переезжает в место с компанией: %s', (_, old) => {
    const result = upload(old, edited);
    expect(result.draft.experience).toHaveLength(1);
    expect(result.draft.experience[0]).toMatchObject({
      employer: 'Northwind Software',
      title: 'Head of Delivery',
      bulletMemoryIds: ['old-resp'],
    });
    expect(result.entries.map((item) => item.memoryId)).toEqual(['new-chr']);
  });

  it('поправленная человеком хронология остаётся, компания и должность становятся на места', () => {
    const result = upload(place('old', 'Northwind Software, London', 'Head of Delivery'), {
      ...edited,
      'old-chr': known('Head of Delivery, Northwind, с марта 2021', 'corrected'),
    });
    expect(result.draft.experience[0]).toMatchObject({
      chronologyMemoryId: 'old-chr',
      employer: 'Northwind Software',
      title: 'Head of Delivery',
      bulletMemoryIds: ['old-resp'],
    });
  });

  it('«должность дважды» с другой датой начала это другое место', () => {
    const result = upload(place('old', 'Head of Delivery', 'Head of Delivery', '2015-01'), edited);
    expect(result.draft.experience[0]!.bulletMemoryIds).toEqual(['new-resp']);
  });
});
