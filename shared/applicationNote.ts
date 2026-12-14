/** B851: заметка кандидата к отклику (макет g20n). */
export interface ApplicationNote {
  readonly id: string;
  readonly applicationId: string;
  readonly body: string;
  /** Написана после назначенного времени собеседования по этому отклику. */
  readonly afterInterview: boolean;
  readonly notedAt: string;
}

export const APPLICATION_NOTE_MAX = 20_000;
