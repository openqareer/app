import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { dayMonth } from '../../../../shared/i18n/dates';
import { criterionLabel } from '../../skills/roleSkillLabels';
import type {
  RoleSkillAssessmentRun,
  RoleSkillEvaluation,
} from '../../../../server/domain/roleSkillAssessment';
import { buildNodePath } from '../routes';

type RunCase = RoleSkillAssessmentRun['cases'][number];

const totalQuestions = (run: RoleSkillAssessmentRun): number =>
  run.dialogueQuestions.length + run.cases.length;

export interface QuestionPosition {
  readonly label: string;
  readonly number: number;
  readonly total: number;
}

/** Разговор о роли и кейсы идут одним рядом вопросов. */
export function dialoguePosition(run: RoleSkillAssessmentRun): QuestionPosition {
  return {
    label: t('О вашем опыте'),
    number: run.currentDialogueIndex + 1,
    total: totalQuestions(run),
  };
}

export function casePosition(run: RoleSkillAssessmentRun, record: RunCase): QuestionPosition {
  const index = run.cases.findIndex((item) => item.assessmentCase.id === record.assessmentCase.id);
  return {
    label: record.assessmentCase.skillName,
    number: run.dialogueQuestions.length + Math.max(index, 0) + 1,
    total: totalQuestions(run),
  };
}

/** Заголовок итога кейса: сколько пунктов ответ раскрыл. */
export function resultTitle(evaluation: Pick<RoleSkillEvaluation, 'criteria'>): string {
  const total = evaluation.criteria.length;
  const done = evaluation.criteria.filter((item) => item.grade === 'confirmed').length;
  if (done === total) {
    return t(
      '{total, plural, one {Раскрыты все # пункт} few {Раскрыты все # пункта} many {Раскрыты все # пунктов} other {Раскрыты все # пункта}}',
      { total },
    );
  }
  if (done === 0) return t('Пункты не раскрыты');
  return t(
    '{done, plural, =1 {Раскрыт # пункт из {total}} one {Раскрыто # пункт из {total}} few {Раскрыто # пункта из {total}} many {Раскрыто # пунктов из {total}} other {Раскрыто # пункта из {total}}}',
    { done, total },
  );
}

/** Заголовок результата на 1440: засчитанный ответ называется засчитанным. */
export function acceptedTitle(evaluation: Pick<RoleSkillEvaluation, 'criteria' | 'grade'>): string {
  if (evaluation.grade === 'not_confirmed') return resultTitle(evaluation);
  const done = evaluation.criteria.filter((item) => item.grade === 'confirmed').length;
  return t(
    'Ответ засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}',
    {
      done,
      total: evaluation.criteria.length,
    },
  );
}

/** «Подтверждено 4 навыка из 6». */
export function confirmedTitle(confirmed: number, total: number): string {
  return t(
    'Подтверждено {confirmed, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}} из {total}',
    { confirmed, total },
  );
}

/** Подтверждать есть что: ответ засчитан, а навык ещё не принят (B734). */
export function canConfirm(record: Pick<RunCase, 'decision' | 'evaluation'>): boolean {
  return record.decision !== 'accepted' && record.evaluation?.grade !== 'not_confirmed';
}

/** 390: «Ответ не засчитан: 1 пункт из 3». */
export function notCountedTitle(evaluation: Pick<RoleSkillEvaluation, 'criteria'>): string {
  const done = evaluation.criteria.filter((item) => item.grade === 'confirmed').length;
  return t(
    'Ответ не засчитан: {done, plural, one {# пункт} few {# пункта} many {# пунктов} other {# пункта}} из {total}',
    {
      done,
      total: evaluation.criteria.length,
    },
  );
}

/** 390: каких пунктов оценки не хватило незасчитанному ответу. */
export function missedLine(evaluation: Pick<RoleSkillEvaluation, 'criteria'>): string | null {
  const missed = evaluation.criteria
    .filter((item) => item.grade !== 'confirmed')
    .map((item) => criterionLabel(item.criterionId).toLocaleLowerCase(interfaceLocale()));
  const last = missed.at(-1);
  if (!last) return null;
  const head = missed.slice(0, -1).join(', ');
  return head
    ? t('Не хватило: {head} и {last}.', { head, last })
    : t('Не хватило: {last}.', { last });
}

/** «0:42» — сколько идёт запись ответа. */
export function recordingTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Путь C04; роль — та, что нажата в «Карьере». */
export function skillCheckPath(role?: string): string {
  const path = buildNodePath('c04');
  return role ? `${path}?role=${encodeURIComponent(role)}` : path;
}

/** Три пункта оценки кейса — `CASE_CRITERIA` на сервере, подписи из прежнего экрана навыков. */
export const caseCriteriaLabels = (): readonly string[] =>
  ['context', 'actions', 'verification'].map(criterionLabel);

export interface DoneSkillRow {
  readonly id: string;
  readonly name: string;
  readonly earned: boolean;
  readonly sub: string;
  /** Кейс, который можно пройти сейчас: уже отвеченный или очередной. */
  readonly checkCaseId: string | null;
}

function notEarnedText(record: RunCase | undefined): string {
  if (!record?.evaluation) return t('Не проверяли');
  const missed = record.evaluation.criteria.find((item) => item.grade !== 'confirmed');
  if (!missed) return t('Не подтверждено');
  const [first = '', ...rest] = missed.explanation.replace(/\.$/u, '');
  return t('Не подтверждено: {reason}', {
    reason: `${first.toLocaleLowerCase(interfaceLocale())}${rest.join('')}`,
  });
}

/** Строки «Итога»: у подтверждённого — день проверки, у остальных — почему и «Проверить». */
export function doneSkillRows(run: RoleSkillAssessmentRun): readonly DoneSkillRow[] {
  return run.skills.map((skill) => {
    const index = run.cases.findIndex((item) => item.assessmentCase.id === skill.caseId);
    const earned = skill.grade === 'confirmed';
    return {
      id: skill.id,
      name: skill.name,
      earned,
      sub: earned
        ? dayMonth(new Date(run.completedAt ?? run.updatedAt))
        : notEarnedText(run.cases[index]),
      checkCaseId:
        !earned && index >= 0 && index <= run.currentCaseIndex ? (skill.caseId ?? null) : null,
    };
  });
}
