/**
 * B811: роль поиска — должность. Факт об опыте из импорта хранит строку
 * «Должность — Компания (2021 — наст. время)», и целиком она в роли не годится.
 */
// Только последняя скобка и не длиннее периода: иначе разбор длинного факта квадратичен.
const LAST_PARENS = /\(([^()]{0,60})\)$/u;
const PERIOD_BODY = /\d{4}.*\s[—–-]\s/u;
const EMPLOYER_SEPARATOR = ' — ';
const NO_TITLE = /^(?:Роль не названа|Role not specified)/u;

/** `draftTitle` — должность из записи об опыте, с которой связан факт. */
export function jobTitleOfRoleFact(statement: string, draftTitle?: string): string {
  const own = draftTitle?.trim();
  if (own) return own;
  const text = statement.trim();
  if (NO_TITLE.test(text)) return '';
  // Без периода строка может быть обычной фразой кандидата — её не режем.
  const tail = LAST_PARENS.exec(text);
  if (!tail || !PERIOD_BODY.test(tail[1] ?? '')) return text;
  const head = text.slice(0, tail.index).trim();
  const cut = head.lastIndexOf(EMPLOYER_SEPARATOR);
  return (cut > 0 ? head.slice(0, cut) : head).trim();
}
