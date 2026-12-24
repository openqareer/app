import type { FastifyBaseLogger } from 'fastify';
import type { SessionAuth } from '../auth/authService';

/**
 * Чек уходит только на подтверждённую почту, как и при первой оплате. Сбой чтения почты у одного
 * человека не останавливает списания остальных.
 */
export async function receiptEmail(
  auth: SessionAuth,
  userId: string,
  options: { readonly verificationRequired: boolean; readonly log: Pick<FastifyBaseLogger, 'error'> },
): Promise<string | null> {
  if (!options.verificationRequired) return null;
  try {
    const user = await auth.getUser?.(userId);
    return user?.candidateId ? ((await auth.getCandidateEmail?.(user.candidateId)) ?? null) : null;
  } catch (error) {
    options.log.error({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'billing_receipt_email_failed');
    return null;
  }
}
