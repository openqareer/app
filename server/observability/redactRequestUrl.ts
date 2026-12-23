/** Keeps the path and query of a logged URL, with token-like parameters censored. */
export function redactRequestUrlForLogs(value: unknown): string {
  if (typeof value !== 'string') return '[REDACTED]';
  try {
    const url = new URL(value, 'http://localhost');
    for (const key of [...url.searchParams.keys()]) {
      const normalized = key.toLowerCase();
      if (
        // signaturevalue и email приходят в адресе уведомления Робокассы.
        ['token', 'code', 'secret', 'password', 'signaturevalue', 'email'].includes(normalized) ||
        normalized.endsWith('_token')
      ) {
        url.searchParams.set(key, '[REDACTED]');
      }
    }
    return `${url.pathname}${url.search}`;
  } catch {
    return '[REDACTED]';
  }
}
