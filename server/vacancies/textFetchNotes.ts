import type { CardRead, SeriesAnswer } from './cardSeries';

/** Имя и код ошибки: по ним `reasonForError` называет причину. Адреса и текста ошибки здесь нет. */
export interface TextFetchErrorNote {
  readonly name: string;
  readonly code?: string;
}

export type SeriesNote = CardRead | { readonly error: TextFetchErrorNote };

export function errorNote(error: unknown): TextFetchErrorNote {
  if (!(error instanceof Error)) return { name: 'Error' };
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return { name: error.name, ...(typeof code === 'string' ? { code } : {}) };
}

export function answerNote(answer: SeriesAnswer): SeriesNote {
  return 'error' in answer ? { error: errorNote(answer.error) } : answer;
}
