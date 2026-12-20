import { t } from '../../shared/i18n/t';
import { INTERVIEW_QUESTION_COUNT } from '../../shared/interviewPlan';

export { INTERVIEW_QUESTION_COUNT };

/** Время ответа справочное: дольше часа (вернулись на следующий день) — пишем час. */
export const MAX_ANSWER_SECONDS = 3_600;

export type InterviewQuestionType = 'behavioral' | 'system_design';
export type InterviewAnswerMode = 'text' | 'voice';
export type InterviewSessionStatus = 'active' | 'paused' | 'interrupted' | 'completed';
export type InterviewAction = 'next' | 'skip' | 'pause' | 'resume' | 'interrupt' | 'finish';

export interface InterviewStorySource {
  readonly id: string;
  readonly title: string;
  readonly sourceFactIds: readonly string[];
}

export interface InterviewQuestion {
  readonly id: string;
  readonly type: InterviewQuestionType;
  readonly topic: string;
  readonly prompt: string;
  readonly storyId: string | null;
  readonly storyTitle: string | null;
  readonly sourceFactIds: readonly string[];
  readonly skipped: boolean;
  readonly answer?: {
    readonly text: string;
    readonly elapsedSeconds: number;
    readonly evaluation: InterviewAnswerEvaluation;
  };
}

export interface InterviewAnswerEvaluation {
  readonly rubric: 'star' | 'system_design';
  readonly criteria: Readonly<Record<string, { readonly points: 0 | 1 | 2; readonly reason: string }>>;
  readonly points: number;
  readonly maxPoints: number;
  readonly feedback?: string;
}

export interface InterviewSession {
  readonly id: string;
  readonly version: number;
  readonly status: InterviewSessionStatus;
  readonly mode: InterviewAnswerMode;
  readonly roleTitle: string;
  readonly applicationId: string | null;
  readonly vacancyTitle: string | null;
  readonly questionTypes: readonly InterviewQuestionType[];
  readonly stressMode: boolean;
  readonly questions: readonly InterviewQuestion[];
  readonly currentQuestionIndex: number;
  readonly startedAt: string;
  readonly updatedAt: string;
}

export interface BuildInterviewQuestionPlanInput {
  readonly roleTitle: string;
  readonly vacancyTitle?: string;
  readonly questionTypes: readonly InterviewQuestionType[];
  readonly stressMode: boolean;
  readonly stories: readonly InterviewStorySource[];
  readonly verifiedSkills?: readonly string[];
  /** Условие задачи, которую кандидат видит на тренировке i03; без неё — общий вопрос. */
  readonly systemDesignPrompt?: string;
  readonly questionIds: readonly string[];
}

export interface CreateInterviewSessionInput extends BuildInterviewQuestionPlanInput {
  readonly id: string;
  readonly mode: InterviewAnswerMode;
  readonly applicationId: string | null;
  readonly now: string;
}


type CriterionDefinition = readonly [
  string,
  readonly string[],
  readonly string[],
  /** Причины за 0, 1 и 2 балла на языке запроса. */
  () => readonly [string, string, string],
];

export const RUBRIC_CRITERIA = {
  behavioral: [
    ['situation', ['ситуац', 'проект', 'команд', 'когда', 'в компании', 'project', 'team', 'company', 'when i', 'while working'], ['в проекте', 'в команде', 'в компании', 'когда', 'on the project', 'on the team', 'at the company', 'when i'], () => [t('Не описан контекст ситуации.'), t('Уточните контекст и ограничения.'), t('Контекст ситуации описан.')]],
    ['task', ['задач', 'цель', 'нужно', 'требован', 'проблем', 'task', 'goal', 'needed', 'had to', 'problem', 'requirement'], ['без потери', 'срок', 'качества', 'критер', 'ограничен', 'deadline', 'quality', 'criteri', 'limit', 'without losing'], () => [t('Не обозначена задача.'), t('Уточните цель и критерий успеха.'), t('Задача и критерий успеха обозначены.')]],
    // B780: руководство — тоже личные действия («руководил», «разбил на этапы», «договорился», «вёл команду»).
    ['action', ['я ', 'мы ', 'сделал', 'настроил', 'внедрил', 'разработал', 'собрал', 'спроектировал', 'руковод', 'разбил', 'договорил', 'вёл ', 'вел ', 'организовал', 'запустил', 'провёл', ' i ', ' we ', 'built', ' led ', 'set up', 'organized', 'launched'], ['настроил', 'автоматизир', 'внедрил', 'разработал', 'собрал', 'оптимизировал', 'руковод', 'разбил', 'договорил', 'вёл ', 'вел ', 'организовал', 'запустил', 'провёл', 'built', 'set up', 'automated', 'implemented', 'designed', 'optimiz', ' led ', 'agreed', 'organized', 'launched', 'negotiated'], () => [t('Не выделены ваши действия.'), t('Уточните ваш личный вклад.'), t('Личные действия описаны конкретно.')]],
    ['result', ['результ', 'сократ', 'увелич', 'снизил', 'достиг', 'получил', 'result', 'reduc', 'increas', 'cut ', 'achiev', 'grew', 'saved'], ['сократ', 'увелич', 'снизил', 'достиг', 'reduc', 'increas', 'cut ', 'achiev', 'grew', 'saved'], () => [t('Не указан результат.'), t('Добавьте наблюдаемый результат.'), t('Результат описан.')]],
  ],
  system_design: [
    ['requirements', ['требован', 'нагруз', 'пользоват', 'latency', 'slo', 'throughput', 'requirement', 'load', 'users', 'constraint'], ['slo', 'latency', 'нагруз', 'throughput', 'load', 'constraint', 'requests per second'], () => [t('Не уточнены требования.'), t('Уточните объём и ограничения.'), t('Требования и ограничения названы.')]],
    ['architecture', ['архитект', 'сервис', 'компонент', 'база', 'очеред', 'кэш', 'database', 'queue', 'architect', 'service', 'component', 'cache'], ['раздел', 'компонент', 'очеред', 'кэш', 'database', 'queue', 'component', 'cache', 'service'], () => [t('Не описаны компоненты решения.'), t('Назовите границы компонентов и потоки данных.'), t('Компоненты решения обозначены.')]],
    ['tradeoffs', ['компромисс', 'альтернатив', 'выбрал', 'почему', 'tradeoff', 'consistency', 'trade-off', 'alternative', 'chose', 'because', 'instead'], ['компромисс', 'альтернатив', 'выбрал', 'почему', 'trade-off', 'alternative', 'chose', 'because'], () => [t('Не объяснён выбор.'), t('Сравните выбранный вариант с альтернативой.'), t('Выбор и компромисс объяснены.')]],
    ['operations', ['монитор', 'резерв', 'повтор', 'ошиб', 'отказ', 'масштаб', 'метрик', 'алерт', 'откат', 'recovery', 'monitor', 'retry', 'retries', 'failure', 'scal', 'metric', 'alert', 'rollback', 'backup'], ['метрик', 'алерт', 'откат', 'повтор', 'резерв', 'recovery', 'metric', 'alert', 'rollback', 'retry', 'retries', 'backup'], () => [t('Не рассмотрена эксплуатация.'), t('Добавьте отказоустойчивость и мониторинг.'), t('Эксплуатация учтена.')]],
  ],
} satisfies Record<InterviewQuestionType, readonly CriterionDefinition[]>;

/** B635: те же четыре критерия для управленческого кейса и рабочей задачи. */
export const CASE_CRITERIA: readonly CriterionDefinition[] = [
  ['requirements', ['цел', 'срок', 'бюджет', 'ограничен', 'требован', 'выясн', 'уточн', 'goal', 'deadline', 'budget', 'constraint', 'requirement', 'clarify'], ['срок', 'бюджет', 'ограничен', 'deadline', 'budget', 'constraint'], () => [t('Не уточнены цели.'), t('Уточните сроки и ограничения.'), t('Цели и ограничения названы.')]],
  ['architecture', ['этап', 'план', 'роль', 'роли', 'команд', 'ответствен', 'приоритет', 'процесс', 'stage', 'plan', 'role', 'team', 'responsib', 'priorit', 'process'], ['этап', 'ответствен', 'приоритет', 'stage', 'responsib', 'priorit'], () => [t('Не описано решение.'), t('Назовите этапы и ответственных.'), t('Решение описано по шагам.')]],
  ['tradeoffs', ['компромисс', 'альтернатив', 'выбрал', 'почему', 'сначала', 'вместо', 'trade-off', 'alternative', 'chose', 'because', 'first', 'instead'], ['компромисс', 'альтернатив', 'выбрал', 'почему', 'вместо', 'trade-off', 'alternative', 'chose', 'because', 'instead'], () => [t('Не объяснён выбор.'), t('Сравните выбранный вариант с альтернативой.'), t('Выбор и компромисс объяснены.')]],
  ['operations', ['показател', 'метрик', 'контрол', 'риск', 'провер', 'запасн', 'metric', 'indicator', 'check', 'risk', 'backup plan'], ['показател', 'метрик', 'риск', 'запасн', 'metric', 'indicator', 'risk', 'backup plan'], () => [t('Не сказано, как проверить результат.'), t('Добавьте показатели и риски.'), t('Контроль результата учтён.')]],
];

function scoreCriterion(
  answer: string,
  cues: readonly string[],
  detailCues: readonly string[],
  reasonsOf: () => readonly [string, string, string],
): { points: 0 | 1 | 2; reason: string } {
  const normalized = answer.toLocaleLowerCase('ru-RU');
  const reasons = reasonsOf();
  const hasCue = cues.some((cue) => normalized.includes(cue));
  if (!hasCue) return { points: 0, reason: reasons[0] };
  const hasDetail = detailCues.some((cue) => normalized.includes(cue));
  return hasDetail
    ? { points: 2, reason: reasons[2] }
    : { points: 1, reason: reasons[1] };
}

/** Общая задача на проектирование, когда условия с экрана i03 нет. */
function designPrompt(input: BuildInterviewQuestionPlanInput, skill: string | null): string {
  const { vacancyTitle: vacancy, roleTitle: role } = input;
  const subject = vacancy
    ? skill
      ? t('Для вакансии «{vacancy}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.', { vacancy, skill })
      : t('Для вакансии «{vacancy}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.', { vacancy })
    : skill
      ? t('Для роли «{role}» с использованием {skill} спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.', { role, skill })
      : t('Для роли «{role}» спроектируйте сервис уведомлений с повторной доставкой и защитой от дублей.', { role });
  return `${subject} ${t('Начните с требований и ограничений.')}`;
}

export function buildInterviewQuestionPlan(
  input: BuildInterviewQuestionPlanInput,
): InterviewQuestion[] {
  const questionTypes: readonly InterviewQuestionType[] = input.questionTypes.length
    ? input.questionTypes
    : ['behavioral'];
  const count = Math.min(INTERVIEW_QUESTION_COUNT, input.questionIds.length);
  // B780 (прод 23.11): «Для ${target}» с target «для вакансии…» давало «Для для вакансии».
  return Array.from({ length: count }, (_, index) => {
    const type = questionTypes[index % questionTypes.length];
    const story = type === 'behavioral' && input.stories.length
      ? input.stories[index % input.stories.length]
      : undefined;
    const skill = input.verifiedSkills?.length
      ? input.verifiedSkills[index % input.verifiedSkills.length]
      : null;
    const prompt = type === 'system_design'
      ? input.systemDesignPrompt ?? designPrompt(input, skill ?? null)
      : story
        ? t('В истории «{title}» опишите ситуацию, задачу, личные действия и проверяемый результат.', { title: story.title })
        : t('Расскажите о профессиональной ситуации, где вы решили сложную задачу. Опишите ситуацию, цель, свои действия и результат из собственного опыта.');
    return {
      id: input.questionIds[index],
      type,
      topic: type,
      prompt: input.stressMode ? `${prompt} ${t('Уточните ограничения и обоснуйте выбранный подход.')}` : prompt,
      storyId: story?.id ?? null,
      storyTitle: story?.title ?? null,
      sourceFactIds: story?.sourceFactIds ?? [],
      skipped: false,
    };
  });
}

export function createInterviewSession(input: CreateInterviewSessionInput): InterviewSession {
  const questions = buildInterviewQuestionPlan(input);
  if (questions.length === 0) throw new Error('interview_questions_required');
  return {
    id: input.id,
    version: 1,
    status: 'active',
    mode: input.mode,
    roleTitle: input.roleTitle,
    applicationId: input.applicationId,
    vacancyTitle: input.vacancyTitle ?? null,
    questionTypes: [...input.questionTypes],
    stressMode: input.stressMode,
    questions,
    currentQuestionIndex: 0,
    startedAt: input.now,
    updatedAt: input.now,
  };
}

export function scoreInterviewAnswer(
  answer: string,
  type: InterviewQuestionType,
  definitions: readonly CriterionDefinition[] = RUBRIC_CRITERIA[type],
): InterviewAnswerEvaluation {
  const text = answer.trim().toLocaleLowerCase('ru-RU');
  const criteria = Object.fromEntries(
    definitions.map(([name, cues, details, reasons]) => [
      name,
      scoreCriterion(text, cues, details, reasons),
    ]),
  );
  if (type === 'behavioral' && /\b\d+(?:[.,]\d+)?\s?(?:%|дн|дней|час|человек|млн|тыс)?\b/u.test(text)) {
    criteria.result = { points: 2, reason: t('Указан числовой результат.') };
  }
  const points = Object.values(criteria).reduce((total, criterion) => total + criterion.points, 0);
  return {
    rubric: type === 'behavioral' ? 'star' : 'system_design',
    criteria,
    points,
    maxPoints: Object.keys(criteria).length * 2,
  };
}

export function recordInterviewAnswer(
  session: InterviewSession,
  answer: string,
  elapsedSeconds: number,
  evaluation: InterviewAnswerEvaluation,
  now: string,
): InterviewSession {
  if (session.status !== 'active') throw new Error('interview_session_not_active');
  const question = session.questions[session.currentQuestionIndex];
  if (!question) throw new Error('interview_question_not_found');
  const text = answer.trim();
  if (!text) throw new Error('interview_answer_required');
  if (!Number.isInteger(elapsedSeconds) || elapsedSeconds < 0 || elapsedSeconds > MAX_ANSWER_SECONDS) {
    throw new Error('interview_elapsed_seconds_invalid');
  }
  if (evaluation.rubric !== (question.type === 'behavioral' ? 'star' : 'system_design')) {
    throw new Error('interview_evaluation_rubric_mismatch');
  }
  const questions = session.questions.map((item, index) =>
    index === session.currentQuestionIndex
      ? { ...item, skipped: false, answer: { text, elapsedSeconds, evaluation } }
      : item,
  );
  return {
    ...session,
    version: session.version + 1,
    questions,
    updatedAt: now,
  };
}

export function transitionInterviewSession(
  session: InterviewSession,
  action: InterviewAction,
  now: string,
): InterviewSession {
  if (session.status === 'completed') throw new Error('interview_session_completed');
  if (action === 'pause' || action === 'interrupt') {
    if (session.status !== 'active') throw new Error('interview_session_not_active');
    return { ...session, status: action === 'pause' ? 'paused' : 'interrupted', version: session.version + 1, updatedAt: now };
  }
  if (action === 'resume') {
    if (session.status !== 'paused' && session.status !== 'interrupted') {
      throw new Error('interview_session_not_resumable');
    }
    return { ...session, status: 'active', version: session.version + 1, updatedAt: now };
  }
  if (action === 'finish') {
    return { ...session, status: 'completed', version: session.version + 1, updatedAt: now };
  }
  if (session.status !== 'active') throw new Error('interview_session_not_active');

  const current = session.questions[session.currentQuestionIndex];
  if (!current) throw new Error('interview_question_not_found');
  if (action === 'next' && !current.answer && !current.skipped) {
    throw new Error('interview_answer_required');
  }
  const questions = action === 'skip'
    ? session.questions.map((question, index) =>
        index === session.currentQuestionIndex ? { ...question, skipped: true } : question,
      )
    : session.questions;
  const nextIndex = session.currentQuestionIndex + 1;
  const completed = nextIndex >= questions.length;
  return {
    ...session,
    version: session.version + 1,
    status: completed ? 'completed' : 'active',
    questions,
    currentQuestionIndex: completed ? session.currentQuestionIndex : nextIndex,
    updatedAt: now,
  };
}

export function summarizeInterviewTopics(
  session: InterviewSession,
): Array<{ topic: string; answered: number; points: number; maxPoints: number }> {
  return session.questionTypes.map((topic) => {
    const questions = session.questions.filter((question) => question.type === topic && question.answer);
    return {
      topic,
      answered: questions.length,
      points: questions.reduce((total, question) => total + (question.answer?.evaluation.points ?? 0), 0),
      maxPoints: questions.reduce((total, question) => total + (question.answer?.evaluation.maxPoints ?? 0), 0),
    };
  });
}
