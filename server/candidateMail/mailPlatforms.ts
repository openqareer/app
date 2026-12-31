export const MAIL_PLATFORMS = [
  'ukg_pro', 'ukg_ready', 'workday', 'adp', 'successfactors', 'taleo', 'gupy', 'pandape', 'other',
] as const;

/**
 * Домены, с которых площадка шлёт коды. Запись появляется только после настоящего письма: пока её нет,
 * код с неизвестного домена применяется лишь после того, как кандидат подтвердит отправителя.
 */
const SENDER_DOMAINS: Partial<Record<string, readonly string[]>> = {};

export function knownSenders(platform: string): readonly string[] {
  return SENDER_DOMAINS[platform] ?? [];
}
