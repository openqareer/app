// Только для сборки сверки (`OQ_PARITY_BUILD=1`, scripts/vite/parityPrepEngine.ts): вопросы из макета.
// Без `window.__OQ_PARITY_PREP__` это настоящий движок.
import {
  generateInterviewPrepBrief as generate,
  type InterviewPrepBrief,
  type InterviewPrepInput,
} from '../../../src/features/interview/interviewPrepEngine';

export interface ParityPrep {
  readonly questions: readonly string[];
  readonly askThem: readonly string[];
}

export function generateInterviewPrepBrief(input: InterviewPrepInput): InterviewPrepBrief {
  const brief = generate(input);
  const mockup = (globalThis as { __OQ_PARITY_PREP__?: ParityPrep }).__OQ_PARITY_PREP__;
  if (!mockup) return brief;
  return {
    ...brief,
    starQuestions: mockup.questions.map((question, index) => ({
      ...brief.starQuestions[index]!,
      id: `parity-q${index + 1}`,
      question,
    })),
    counterQuestions: mockup.askThem,
    fromDescription: mockup.questions.length,
  };
}
