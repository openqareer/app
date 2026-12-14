// Сверка career-skills: прогон «Руководитель проектного офиса» с данными макета (5 вопросов, 6 навыков).
import { baseRun, type SkillRun } from '../skillCheckFixture';

export const PMO_ROLE = 'Руководитель проектного офиса';
const DONE_AT = '2026-12-01T09:00:00.000Z';

const SKILLS = [
  'Отчётность для руководства',
  'Управление сроками',
  'Управление портфелем проектов',
  'Бюджет проектов',
  'Логистика и склады',
] as const;
const PROMPTS: Readonly<Record<string, string>> = {
  'Управление сроками':
    'Проект в трёх филиалах отстаёт от плана на месяц. Что вы сделаете в первую неделю?',
};

type Grade = 'confirmed' | 'partial' | 'not_confirmed';

/** Оценка как в макете: заголовок пункта и пояснение к нему. */
export function pmoEvaluation(answer: string, grades: readonly Grade[]) {
  const text = [
    'Соберёте руководителей филиалов и найдёте, где застряли',
    'В тот же день назовёте новый срок и что сдвигаете',
    'Не сказали, что поменяете в плане и в отчётах',
  ];
  return {
    candidateAnswer: answer,
    grade: grades.every((grade) => grade === 'confirmed') ? 'confirmed' : 'partial',
    criteria: grades.map((grade, index) => ({
      criterionId: ['context', 'actions', 'result'][index] ?? `k${index}`,
      grade,
      explanation: text[index] ?? `Пункт ${index + 1}`,
      candidateExcerpt: 'разбор причин с командой',
      sourceRefIds: [],
    })),
  };
}

type CaseState = {
  status: 'pending' | 'answered' | 'skipped';
  answer: string | null;
  evaluation: unknown;
  decision?: 'accepted' | 'declined';
};

/** В итоге: четыре кейса подтверждены, пятый не раскрыт, шестой пропущен; иначе все ждут ответа. */
function finishedCase(index: number, done: boolean): CaseState {
  if (!done) return { status: 'pending', answer: null, evaluation: null };
  if (index < 4)
    return {
      status: 'answered',
      answer: 'ответ',
      evaluation: pmoEvaluation('ответ', ['confirmed', 'confirmed', 'confirmed']),
      decision: 'accepted',
    };
  if (index === 4) {
    const base = pmoEvaluation('ответ', ['confirmed', 'confirmed', 'partial']);
    const [, , last] = base.criteria;
    const criteria = [
      ...base.criteria.slice(0, 2),
      { ...last!, explanation: 'В ответе не было примера.' },
    ];
    return {
      status: 'answered',
      answer: 'ответ',
      evaluation: { ...base, criteria },
      decision: 'declined',
    };
  }
  return { status: 'skipped', answer: null, evaluation: null };
}

/** Прогон: второй вопрос открыт; `done` — все ответы даны, итог проверки. */
export function pmoRun(done = false): SkillRun {
  const base = baseRun();
  const [template] = base.cases;
  // В итоге у «Английский B2» есть кейс, который ещё не отвечен: на строке «Проверить».
  const names = done ? [...SKILLS, 'Английский B2'] : SKILLS;
  const cases = names.map((name, index) => ({
    ...template!,
    assessmentCase: {
      ...template!.assessmentCase,
      id: `c${index + 1}`,
      skillId: `skill-c${index + 1}`,
      skillName: name,
      prompt: PROMPTS[name] ?? `Расскажите, как вы работаете с темой «${name}».`,
    },
    ...finishedCase(index, done),
  }));
  const confirmed = done ? 4 : 1;
  const skills = [
    ...SKILLS.map((name, index) => ({
      id: `skill-c${index + 1}`,
      name,
      isKeySkill: true,
      grade: index < confirmed ? ('confirmed' as const) : ('not_confirmed' as const),
      explanation: 'x',
      caseId: `c${index + 1}`,
      sourceRefs: [],
    })),
    {
      id: 'skill-c6',
      name: 'Английский B2',
      isKeySkill: false,
      grade: 'not_confirmed' as const,
      explanation: 'x',
      caseId: done ? 'c6' : null,
      sourceRefs: [],
    },
  ];
  // Список навыков в итоге идёт в порядке макета, а не в порядке вопросов.
  const ordered = [...skills].sort(
    (a, b) => Number(b.name === 'Управление сроками') - Number(a.name === 'Управление сроками'),
  );
  return {
    ...base,
    roleTitle: PMO_ROLE,
    status: done ? 'complete' : 'cases',
    completedAt: done ? DONE_AT : null,
    dialogueQuestions: [],
    currentDialogueIndex: 0,
    currentCaseIndex: done ? 6 : 1,
    cases,
    skills: ordered as SkillRun['skills'],
    profileChange: done ? { memoryIds: ['m1', 'm2'], revertedAt: null } : undefined,
    readiness: { ready: done, confirmedCount: confirmed, missingKeySkillIds: [] },
  };
}
