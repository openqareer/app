import type { SessionAuth } from '../auth/authService';

/** Чек уходит только на подтверждённую почту, как и при первой оплате. */
export async function receiptEmail(auth: SessionAuth, userId: string): Promise<string | null> {
  const user = await auth.getUser?.(userId);
  return user?.candidateId ? ((await auth.getCandidateEmail?.(user.candidateId)) ?? null) : null;
}
