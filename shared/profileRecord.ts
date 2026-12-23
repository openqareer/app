/**
 * Записи профиля «Заголовок\nПоле: значение» (образование, язык, место
 * работы) — данные для экрана профиля, а не фразы: в письмо их не цитируем (B496)
 * и не просим проверить как утверждение (B869).
 */
export function isStructuredRecordStatement(statement: string): boolean {
  return /\n[^\n:]{2,40}:\s/u.test(statement);
}
