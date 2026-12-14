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
    label: 'О вашем опыте',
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

function points(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'пункт';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'пункта';
  return 'пунктов';
}

/** Заголовок итога кейса: сколько пунктов ответ раскрыл. */
export function resultTitle(evaluation: Pick<RoleSkillEvaluation, 'criteria'>): string {
  const total = evaluation.criteria.length;
  const done = evaluation.criteria.filter((item) => item.grade === 'confirmed').length;
  if (done === total) return `Раскрыты все ${total} ${points(total)}`;
  if (done === 0) return 'Пункты не раскрыты';
  return `${done === 1 ? 'Раскрыт' : 'Раскрыто'} ${done} ${points(done)} из ${total}`;
}

/** Заголовок результата на 1440: засчитанный ответ называется засчитанным. */
export function acceptedTitle(evaluation: Pick<RoleSkillEvaluation, 'criteria' | 'grade'>): string {
  if (evaluation.grade === 'not_confirmed') return resultTitle(evaluation);
  const done = evaluation.criteria.filter((item) => item.grade === 'confirmed').length;
  return `Ответ засчитан: ${done} ${points(done)} из ${evaluation.criteria.length}`;
}

/** «Подтверждено 4 навыка из 6». */
export function confirmedTitle(confirmed: number, total: number): string {
  const mod10 = confirmed % 10;
  const mod100 = confirmed % 100;
  const few = mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14);
  const noun = mod10 === 1 && mod100 !== 11 ? 'навык' : few ? 'навыка' : 'навыков';
  return `Подтверждено ${confirmed} ${noun} из ${total}`;
}

/** Подтверждать есть что: ответ засчитан, а навык ещё не принят (B734). */
export function canConfirm(record: Pick<RunCase, 'decision' | 'evaluation'>): boolean {
  return record.decision !== 'accepted' && record.evaluation?.grade !== 'not_confirmed';
}

/** 390: «Ответ не засчитан: 1 пункт из 3». */
export function notCountedTitle(evaluation: Pick<RoleSkillEvaluation, 'criteria'>): string {
  const done = evaluation.criteria.filter((item) => item.grade === 'confirmed').length;
  return `Ответ не засчитан: ${done} ${points(done)} из ${evaluation.criteria.length}`;
}

/** 390: каких пунктов оценки не хватило незасчитанному ответу. */
export function missedLine(evaluation: Pick<RoleSkillEvaluation, 'criteria'>): string | null {
  const missed = evaluation.criteria
    .filter((item) => item.grade !== 'confirmed')
    .map((item) => criterionLabel(item.criterionId).toLocaleLowerCase('ru'));
  const last = missed.at(-1);
  if (!last) return null;
  const head = missed.slice(0, -1).join(', ');
  return `Не хватило: ${head ? `${head} и ${last}` : last}.`;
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
export const CASE_CRITERIA_LABELS: readonly string[] = ['context', 'actions', 'verification'].map(
  criterionLabel,
);

export interface DoneSkillRow {
  readonly id: string;
  readonly name: string;
  readonly earned: boolean;
  readonly sub: string;
  /** Кейс, который можно пройти сейчас: уже отвеченный или очередной. */
  readonly checkCaseId: string | null;
}

const dayMonth = (iso: string): string =>
  new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

function notEarnedText(record: RunCase | undefined): string {
  if (!record?.evaluation) return 'Не проверяли';
  const missed = record.evaluation.criteria.find((item) => item.grade !== 'confirmed');
  if (!missed) return 'Не подтверждено';
  const [first = '', ...rest] = missed.explanation.replace(/\.$/u, '');
  return `Не подтверждено: ${first.toLocaleLowerCase('ru')}${rest.join('')}`;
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
      sub: earned ? dayMonth(run.completedAt ?? run.updatedAt) : notEarnedText(run.cases[index]),
      checkCaseId:
        !earned && index >= 0 && index <= run.currentCaseIndex ? (skill.caseId ?? null) : null,
    };
  });
}
