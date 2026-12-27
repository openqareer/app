/** Неактивная кнопка отклика HRMOS «募集終了»: сама фраза в тексте вакансии закрытием не считается. */
const CLOSED_APPLY_BUTTON =
  /<(a|button)\b[^>]*\bclass=["'](?=[^"']*\bsg-button\b)(?=[^"']*\bdisabled\b)[^"']*["'][^>]*>\s*募集終了\s*<\/\1>/u;

export function hrmosApplyClosed(url: string, html: string): boolean {
  return /^https:\/\/hrmos\.co\//i.test(url) && CLOSED_APPLY_BUTTON.test(html);
}
