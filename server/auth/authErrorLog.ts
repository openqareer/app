/**
 * Фоновые и откатные сбои хранилищ входа не должны пропадать молча. В журнал идёт только событие и код
 * ошибки: текст драйвера может содержать хост, имя пользователя или данные из запроса.
 */
type Sink = (event: string, code: string) => void;

let sink: Sink | undefined;

export function setAuthErrorSink(next: Sink | undefined): void {
  sink = next;
}

export function errorCodeOf(cause: unknown): string {
  const code = (cause as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : cause instanceof Error ? cause.name : 'unknown';
}

export function reportAuthError(event: string, cause: unknown): void {
  try {
    sink?.(event, errorCodeOf(cause));
  } catch {
    // Журнал сам не должен ломать откат.
  }
}
