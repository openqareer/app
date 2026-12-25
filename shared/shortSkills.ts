/**
 * B960: навыки, в названии которых меньше двух букв. Перечислены поимённо: любая другая короткая
 * строка в резюме — номер страницы, знак или обрывок слова.
 */
const SHORT_SKILL = /^(?:[CR]|[CcСс](?:\+\+|#)|1[CcСс])$/u;
const SINGLE_LETTER = /^\p{L}$/u;

export function isShortSkill(value: string): boolean {
  return SHORT_SKILL.test(value.trim());
}

/** Одна посторонняя буква («C, R, D») — ещё не рассыпанное слово. */
const MIN_STRAY_LETTERS = 2;

/** Рассыпанное по буквам слово («D, o, c, k, e, r») не даёт навыков «C» и «R». */
export function withoutStrayLetters(skills: readonly string[]): string[] {
  const stray = skills.filter((skill) => SINGLE_LETTER.test(skill.trim()) && !isShortSkill(skill));
  return stray.length >= MIN_STRAY_LETTERS ? skills.filter((skill) => !SINGLE_LETTER.test(skill.trim())) : [...skills];
}
