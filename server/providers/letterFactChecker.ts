import {
  LETTER_FACT_INSTRUCTIONS,
  LETTER_FACT_TASK,
  letterFactPrompt,
  letterFactVerdict,
  type LetterFactInput,
  type LetterFactVerdict,
} from '../domain/letterFactCheck';
import { BulkChannelUnavailable, type BulkLlmClient } from './bulkLlmClient';

export type LetterFactChecker = (input: LetterFactInput) => Promise<LetterFactVerdict>;

const OUTPUT_TOKENS = 3_000;

/**
 * B1012: сверка письма автоотклика с профилем. Идёт общим каналом дешёвых моделей: расход пишется в
 * общий журнал отдельной задачей и держится его лимитами, данные кандидата модели не хранят.
 */
export function createLetterFactChecker(
  bulk: Pick<BulkLlmClient, 'complete'> | null | undefined,
  onError: (error: unknown) => void = () => undefined,
  /** Чей расход: у каждого прогона свой потолок. */
  run: string = LETTER_FACT_TASK,
): LetterFactChecker {
  return async (input) => {
    if (!bulk) return { kind: 'unread' };
    try {
      const { content } = await bulk.complete({
        runId: `${run}:${new Date().toISOString().slice(0, 10)}`,
        task: LETTER_FACT_TASK,
        dataClass: 'candidate',
        prefix: LETTER_FACT_INSTRUCTIONS,
        input: letterFactPrompt(input),
        maxTokens: OUTPUT_TOKENS,
        // Битый ответ — повод спросить следующую модель, а не поверить этой.
        accept: (answer) => letterFactVerdict(answer, input).kind !== 'unread',
      });
      return letterFactVerdict(content, input);
    } catch (error) {
      onError(error);
      return { kind: error instanceof BulkChannelUnavailable ? 'later' : 'unread' };
    }
  };
}
