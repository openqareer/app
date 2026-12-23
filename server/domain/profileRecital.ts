import { withoutWriteClaims } from './factCorrection';
import { saysTheSame } from './profilePackageCheck';

/**
 * B930: правки профиля стоят в карточке, поэтому из реплики уходит всё, что её повторяет: списки,
 * «вставьте в профиль», слова о том, меняет ли консультант профиль, и та же мысль второй раз.
 */
const LIST_ITEM = /^\s*(?:[-–—•*]|\d+[.)])\s+/u;
const HAND_WORK =
  /(?:встав(?:ьте|ь|ить)|скопируй|внес(?:ите|и|ти)|добав(?:ьте|ь|ить)|перенес(?:ите|и|ти)|запиш(?:ите|и)|обнов(?:ите|и)|paste|copy|add|put)(?=$|[^\p{L}])/iu;
const PROFILE_WORD = /профил|резюме|раздел|о себе|навык|проект|profile|resume|section|skills/iu;
const SELF_WRITE =
  /(?:^|[^\p{L}])(?:я\s+)?(?:(?:не\s+)?(?:мен(?:яю|ял)|внош|вн[её]с|вношу|запис(?:ал|ываю)|обновил|добавил|исправил|могу\s+(?:изменить|внести|записать|править))|(?:сам\s+)?профиль\s+я\s+не)/iu;
/** О карточке реплика не говорит: пакет может оказаться пустым, а карточка видна сама. */
const CARD_WORD =
  /правк\p{L}*.*(?:ниже|карточк)|(?:ниже|карточк).*правк|слаб\p{L}+ мест\p{L}* .*не (?:внош|вынош|внес|вынес)|edits?\b.*\b(?:below|card)/iu;
const MAX_SENTENCES = 4;

const sentencesOf = (line: string): string[] => line.split(/(?<=[.!?…])\s+(?=[\p{Lu}«"“\d])/u);

const recites = (sentence: string): boolean =>
  !sentence.trim().endsWith('?') &&
  (CARD_WORD.test(sentence) ||
    (PROFILE_WORD.test(sentence) && (HAND_WORK.test(sentence) || SELF_WRITE.test(sentence))));

/** Пока ответ пишется, показываем только законченные предложения: лишнее не мелькнёт на экране. */
export function profileReplyDraft(text: string): string {
  const end = Math.max(...['.', '!', '?', '…'].map((mark) => text.lastIndexOf(mark)));
  return shortReply(text.slice(0, end + 1));
}

/** Чистка не оставила ничего — показываем сам ответ, только без ложного «я обновил профиль». */
export function withoutProfileRecital(message: string): string {
  return shortReply(message) || withoutWriteClaims(message, false);
}

function shortReply(message: string): string {
  const kept: string[] = [];
  for (const line of message.split('\n')) {
    if (!line.trim() || LIST_ITEM.test(line)) continue;
    for (const sentence of sentencesOf(line)) {
      const text = sentence.trim();
      // «Для профиля:» без списка под ним ничего не значит.
      if (!text || text.endsWith(':') || recites(text)) continue;
      if (kept.some((earlier) => saysTheSame(earlier, text))) continue;
      kept.push(text);
    }
  }
  const question = kept.filter((sentence) => sentence.endsWith('?')).at(-1);
  const short = kept.slice(0, MAX_SENTENCES);
  const complete =
    question && !short.includes(question) ? [...short.slice(0, -1), question] : short;
  return complete.join(' ');
}
