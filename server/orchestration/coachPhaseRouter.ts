import type { CoachPhase } from '../domain/coach';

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
    pattern:
      /(?:рынок|ваканси|работодател|компани|зарплат|market|vacanc|salary)/iu,
  },
  {
    phase: 'role',
    pattern:
      /(?:карьерн(?:ый|ого) трек|направлени|роль|позиционирован|career track|career path|target role)/iu,
  },
  {
    phase: 'evidence',
    pattern:
      /(?:доказательств|результат работы|достижени|метрик|evidence|achievement)/iu,
  },
];

/** Рассказ о своей работе длиннее вопроса: слово «отклик» в нём — о продукте, а не просьба о письме. */
const STORY_CHARS = 400;

const matches = (phase: CoachPhase, content: string): boolean =>
  PHASE_SIGNALS.some((signal) => signal.phase === phase && signal.pattern.test(content));

export function selectCoachPhase(input: {
  content: string;
  previousPhase: CoachPhase | null;
}): CoachPhase {
  if (input.content.length >= STORY_CHARS && matches('resume', input.content)) return 'resume';
  return (
    PHASE_SIGNALS.find(({ pattern }) => pattern.test(input.content))?.phase ??
    input.previousPhase ??
    'discovery'
  );
}
