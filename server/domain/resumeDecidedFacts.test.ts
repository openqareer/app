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

const education = (id: string): ResumeEducationInput => ({ id, evidenceMemoryId: id, institution: 'Университет' });
const draftOf = (...ids: string[]): ResumeDraft => ({
  candidate: {},
  experience: [],
  education: ids.map(education),
  languages: [],
});
const entry = (memoryId: string, statement: string): PlannedEntry => ({ memoryId, domain: 'other', statement });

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

const known = (statement: string, status: string): KnownFact => ({ domain: 'other', statement, status });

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

  it('подтверждённое, которого уточнение не назвало, остаётся; у обычной загрузки файла его нет', () => {
    const plan = { entries: [entry('new-other', 'Другой университет, 1999')], draft: draftOf('new-other') };
    const facts = { 'old-edu': known(UNIVERSITY, 'confirmed') };

    const refined = applyHumanDecisions(plan, context({ facts, keepAbsent: true }));
    expect(refined.draft.education.map((item) => item.evidenceMemoryId)).toEqual(['new-other', 'old-edu']);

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
      { entries: [entry('new-edu', UNIVERSITY), entry('new-two', 'Второй университет, 2016')], draft: draftOf('new-edu', 'new-two') },
      context({ previous: undefined, rejectedDigests: new Set([textDigest(UNIVERSITY)]) }),
    );
    expect(result.entries.map((item) => item.memoryId)).toEqual(['new-two']);
    expect(result.draft.education.map((item) => item.evidenceMemoryId)).toEqual(['new-two']);
  });

  it('два разных диплома одного вуза с разным годом не сливаются в один', () => {
    const second = 'Северный технический университет, магистратура, 2016';
    const result = applyHumanDecisions(
      { entries: [entry('new-a', UNIVERSITY), entry('new-b', second)], draft: draftOf('new-a', 'new-b') },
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
    const draftWith = (id: string): ResumeDraft => ({ candidate: {}, experience: [], education: [], languages: [language(id)] });
    const result = applyHumanDecisions(
      { entries: [entry('new-lang', 'Английский — C1')], draft: draftWith('new-lang') },
      context({ previous: draftWith('old-lang'), facts: { 'old-lang': known('Английский — B2', 'confirmed') } }),
    );
    expect(result.draft.languages.map((item) => item.evidenceMemoryId)).toEqual(['old-lang']);
    expect(result.entries).toEqual([]);
  });
});
