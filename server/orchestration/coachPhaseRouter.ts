import type { CoachPhase } from '../domain/coach';
import { isPastedVacancy } from '../domain/profilePackageTrigger';

const PHASE_SIGNALS: ReadonlyArray<{
  phase: CoachPhase;
  pattern: RegExp;
}> = [
  {
    phase: 'targeting',
    pattern:
      /(?:отклик|сопроводительн|application|cover letter|личн(?:ый|ое) (?:контакт|сообщение)|outreach)/iu,
  },
  {
    phase: 'resume',
    pattern:
      /(?:резюме|\bcv\b|resume|experience|профил(?:ь|я|е)|обо мне|о себе|опыт(?: работы)?|заголовок)/iu,
  },
  {
    phase: 'market',
    pattern: /(?:рынок|ваканси|работодател|компани|зарплат|market|vacanc|salary)/iu,
  },
  {
    phase: 'role',
    pattern:
      /(?:карьерн(?:ый|ого) трек|направлени|роль|позиционирован|career track|career path|target role)/iu,
  },
  {
    phase: 'evidence',
    pattern: /(?:доказательств|результат работы|достижени|метрик|evidence|achievement)/iu,
  },
];

/** Прямая просьба об отклике или письме, какой бы длины ни был текст рядом. */
const LETTER_REQUEST =
  /(?<!\p{L})(?:напиши|составь|подготовь|сделай|перепиши|сократи|помоги|write|draft|prepare|shorten)(?:те)?(?:\s+[\p{L}-]+){0,3}\s+(?:письм|отклик|letter|application)/iu;
/** Длинный рассказ о себе: слово «отклик» в нём — о самой работе, а не просьба о письме. */
const STORY_CHARS = 400;

const matches = (phase: CoachPhase, content: string): boolean =>
  PHASE_SIGNALS.some((signal) => signal.phase === phase && signal.pattern.test(content));

export function selectCoachPhase(input: {
  content: string;
  previousPhase: CoachPhase | null;
}): CoachPhase {
  const { content } = input;
  if (isPastedVacancy(content) || LETTER_REQUEST.test(content)) return 'targeting';
  if (content.length >= STORY_CHARS && matches('resume', content)) return 'resume';
  return (
    PHASE_SIGNALS.find(({ pattern }) => pattern.test(input.content))?.phase ??
    input.previousPhase ??
    'discovery'
  );
}
