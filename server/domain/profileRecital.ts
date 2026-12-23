import { withoutWriteClaims } from './factCorrection';

/**
 * B930: правки профиля стоят в карточке. Из ответа уходит только неправда рядом с ней: «я обновил
 * профиль» и «вставьте это в профиль». Списки, совет и длина ответа — дело консультанта.
 */
const PROFILE_WORD = /профил|резюме|«О себе»|profile|resume/iu;
/** Только о себе: «я обновил», «обновил…» в начале. «Что вы изменили» — вопрос по делу. */
const WRITE_CLAIM =
  /(?:^\s*|(?<!\p{L})я\s+(?:уже\s+|только что\s+)?)(?:обновил|добавил|вн[её]с|внесла|записал|исправил|изменил|дополнил)а?(?!\p{L})|(?<!\p{L})i(?:'ve| have)? (?:just )?(?:updated|added|edited|changed)(?!\p{L})/iu;
const PASTE_YOURSELF =
  /(?<!\p{L})(?:вставь|скопируй|внеси|перенеси)(?:те)?(?!\p{L})|(?<!\p{L})(?:paste|copy) (?:this|it|these|the)(?!\p{L})/iu;
const LIST_ITEM = /^\s*(?:[-–—•*]|\d+[.)])\s+/u;

const isFalse = (sentence: string): boolean =>
  !sentence.trim().endsWith('?') &&
  PROFILE_WORD.test(sentence) &&
  (WRITE_CLAIM.test(sentence) || PASTE_YOURSELF.test(sentence));

/** Пункт списка — часть ответа на просьбу, его не трогаем. */
const cleanLine = (line: string): string | null => {
  if (LIST_ITEM.test(line)) return line;
  const sentences = line.split(/(?<=[.!?…])(?=\s)/u);
  const kept = sentences.filter((sentence) => !isFalse(sentence));
  if (kept.length === sentences.length) return line;
  return kept.length > 0 ? kept.join('').trimStart() : null;
};

const clean = (message: string): string =>
  message
    .split('\n')
    .map(cleanLine)
    .filter((line) => line !== null)
    .join('\n')
    .trim();

/** Пока ответ пишется, показываем только законченное: лишнее не мелькнёт на экране. */
export function profileReplyDraft(text: string): string {
  const end = Math.max(...['.', '!', '?', '…', '\n'].map((mark) => text.lastIndexOf(mark)));
  return clean(text.slice(0, end + 1));
}

export function withoutProfileRecital(message: string): string {
  return clean(message) || withoutWriteClaims(message, false);
}
