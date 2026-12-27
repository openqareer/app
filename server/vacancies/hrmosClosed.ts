/**
 * Неактивная кнопка отклика HRMOS «募集終了»: сама фраза в тексте вакансии закрытием не считается.
 * Длины ограничены и `<` внутри тега нет: страница чужая, перебор не должен расти с её размером.
 */
const CLOSED_BUTTON = /<(a|button)\b([^<>]{0,300})>\s{0,80}募集終了\s{0,80}<\/\1>/gu;
const CLASS_ATTRIBUTE = /\bclass=["']([^"'<>]{0,200})["']/u;

export function hrmosApplyClosed(url: string, html: string): boolean {
  if (!/^https:\/\/hrmos\.co\//i.test(url)) return false;
  return [...html.matchAll(CLOSED_BUTTON)].some(([, , attributes = '']) => {
    const classes = CLASS_ATTRIBUTE.exec(attributes)?.[1]?.split(/\s+/) ?? [];
    return classes.includes('sg-button') && classes.includes('disabled');
  });
}
