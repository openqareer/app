import { describe, expect, it } from 'vitest';
import type { RoleSkillAssessmentRun } from '../../../../server/domain/roleSkillAssessment';
import {
  casePosition,
  dialoguePosition,
  missedLine,
  notCountedTitle,
  recordingTime,
  canConfirm,
  resultTitle,
  skillCheckPath,
} from './skillCheckModel';

type RunCase = RoleSkillAssessmentRun['cases'][number];

const evaluation = (grades: readonly ('confirmed' | 'partial' | 'not_confirmed')[]) => ({
  candidateAnswer: 'ответ',
  grade: grades[0] ?? 'confirmed',
  criteria: grades.map((grade, index) => ({
    criterionId: `c${index}`,
    grade,
    explanation: `пункт ${index}`,
    candidateExcerpt: `цитата ${index}`,
    sourceRefIds: [],
  })),
});

const runCase = (skillName: string, status: RunCase['status'] = 'pending'): RunCase =>
  ({
    assessmentCase: {
      id: `case-${skillName}`,
      skillId: `s-${skillName}`,
      skillName,
      prompt: 'Что вы сделаете?',
    },
    status,
    answer: null,
    evaluation: null,
  }) as unknown as RunCase;

const run = (patch: Partial<RoleSkillAssessmentRun> = {}): RoleSkillAssessmentRun =>
  ({
    roleTitle: 'Руководитель разработки',
    dialogueQuestions: ['a', 'b', 'c'],
    currentDialogueIndex: 1,
    cases: [runCase('Go'), runCase('Сроки')],
    currentCaseIndex: 1,
    skills: [
      { id: 's-Go', name: 'Go', grade: 'confirmed', caseId: 'case-Go' },
      { id: 's-Сроки', name: 'Сроки', grade: 'not_confirmed', caseId: 'case-Сроки' },
      { id: 's-K8s', name: 'Kubernetes', grade: 'not_confirmed', caseId: null },
    ],
    status: 'cases',
    ...patch,
  }) as unknown as RoleSkillAssessmentRun;

describe('skillCheckModel', () => {
  it('numbers dialogue and cases as one row of questions', () => {
    expect(dialoguePosition(run())).toEqual({ label: 'О вашем опыте', number: 2, total: 5 });
    const current = run();
    expect(casePosition(current, current.cases[1]!)).toEqual({
      label: 'Сроки',
      number: 5,
      total: 5,
    });
  });

  it('titles the case result by criteria disclosed', () => {
    expect(resultTitle(evaluation(['confirmed', 'confirmed', 'confirmed']))).toBe(
      'Раскрыты все 3 пункта',
    );
    expect(resultTitle(evaluation(['confirmed', 'partial', 'not_confirmed']))).toBe(
      'Раскрыт 1 пункт из 3',
    );
    expect(resultTitle(evaluation(['not_confirmed', 'not_confirmed']))).toBe('Пункты не раскрыты');
    expect(resultTitle(evaluation(Array(5).fill('confirmed')))).toBe('Раскрыты все 5 пунктов');
  });

  it('asks to confirm only a counted and not yet accepted answer', () => {
    const record = (grade: 'confirmed' | 'partial' | 'not_confirmed', decision?: 'accepted') =>
      ({ decision, evaluation: { grade } }) as unknown as RunCase;
    expect(canConfirm(record('partial'))).toBe(true);
    expect(canConfirm(record('confirmed', 'accepted'))).toBe(false);
    expect(canConfirm(record('not_confirmed'))).toBe(false);
  });

  it('says what a not counted answer lacked (390)', () => {
    const missed = evaluation(['confirmed', 'not_confirmed', 'partial']);
    const named = {
      criteria: missed.criteria.map((item, index) => ({
        ...item,
        criterionId: ['context', 'actions', 'verification'][index]!,
      })),
    };
    expect(notCountedTitle(named)).toBe('Ответ не засчитан: 1 пункт из 3');
    expect(missedLine(named)).toBe('Не хватило: порядок действий и проверка результата.');
    expect(missedLine(evaluation(['confirmed']))).toBeNull();
  });

  it('shows recording time as minutes and seconds', () => {
    expect(recordingTime(0)).toBe('0:00');
    expect(recordingTime(42)).toBe('0:42');
    expect(recordingTime(125)).toBe('2:05');
  });

  it('builds the check path with an optional role', () => {
    expect(skillCheckPath()).toBe('/app/career/skills');
    expect(skillCheckPath('Тимлид QA')).toBe(
      '/app/career/skills?role=%D0%A2%D0%B8%D0%BC%D0%BB%D0%B8%D0%B4%20QA',
    );
  });
});
