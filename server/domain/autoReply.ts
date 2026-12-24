import type { ChatMessage } from '../../shared/applicationChat';
import { pendingChatQuestions } from '../../shared/chatQuestions';
import { pluralRu } from '../../shared/pluralRu';
import { canonicalizeSkill } from '../connectors/managementSkillsDictionary';
import { contradictsYears } from './experienceClaims';
import { languageAnswers, type LanguageFact } from './languageAnswers';
import {
  careerYears,
  monthIndex,
  showsSkill,
  skillYearAnswers,
  type WorkplaceSkills,
} from './manualApplyQuestions';

/**
 * B947: что приложение само отвечает работодателю по поручению. Список тем закрытый: контакты,
 * годы опыта, уровень языка. Любое нераспознанное предложение — и всё сообщение ждёт человека.
 */
export interface AutoReplyFacts {
  readonly email?: string;
  readonly phone?: string;
  readonly languages: readonly LanguageFact[];
  readonly experience: readonly WorkplaceSkills[];
  /** Заголовок и «О себе»: названное там число лет не должно расходиться с датами. */
  readonly statements: readonly string[];
  readonly now: Date;
}

export interface AutoReplyAnswer {
  readonly question: string;
  readonly answer: string;
}

export interface AutoReplyPlan {
  /** Когда пришёл последний вопрос: на него отвечают один раз. */
  readonly askedAt: string;
  /** Последнее сообщение, которое видели при решении: всё новее отменяет отправку. */
  readonly seenUntil: string;
  readonly text: string;
  readonly answers: readonly AutoReplyAnswer[];
}

/** Приветствие и благодарность вопроса не несут. */
const COURTESY =
  /^(?:[Зз]дравствуйте|[Дд]обрый (?:день|вечер)|[Дд]оброе утро|[Пп]риветствую|[Пп]ривет|[Сс]пасибо(?: за (?:[Вв]аш )?отклик)?|[Hh]ello|[Hh]i|[Gg]ood (?:morning|afternoon|day)|[Tt]hank you(?: for applying)?)(?:, \p{Lu}\p{Ll}+)?[.!]?$/u;
const LEAD_IN = /^(?:(?:подскажите|напишите|укажите|уточните|скажите),? )?(?:пожалуйста,? )?/u;

const PHONE = [
  /^(?:какой )?(?:у вас )?(?:ваш )?(?:контактный )?(?:номер телефона|телефон)(?: для связи)?$/u,
  /^(?:what is |what's )?your (?:contact )?phone(?: number)?$/u,
];
const EMAIL = [
  /^(?:какой |какая )?(?:у вас )?(?:ваш[а]? )?(?:контактн(?:ый|ая) )?(?:email|e-mail|почта|электронная почта|электронный адрес|адрес электронной почты)(?: для связи)?$/u,
  /^(?:what is |what's )?your (?:contact )?e-?mail(?: address)?$/u,
];
const TOTAL_YEARS = [
  /^сколько (?:у вас )?(?:всего )?лет (?:у вас )?(?:общего )?опыта(?: работы)?(?: у вас)?$/u,
  /^how many years of (?:work )?experience do you have$/u,
];
const SKILL_YEARS = [
  /^сколько (?:у вас )?лет (?:у вас )?опыта(?: работы)?(?: у вас)?(?::| в| с| со| на| по) (.+)$/u,
  /^how many years of (?:work )?experience do you have (?:with|in|using) (.+)$/u,
];
const LANG =
  '(?:английск\\p{L}+|немецк\\p{L}+|французск\\p{L}+|испанск\\p{L}+|китайск\\p{L}+|english|german|french|spanish|chinese)';
const LEVEL = [
  `^(?:владеете ли вы |знаете ли вы )${LANG}(?: язык(?:ом)?)?(?: на уровне(?: не ниже)? [abcавс][12](?: и выше)?)$`,
  `^(?:какой )?(?:у вас )?уровень (?:владения )?${LANG}(?: языка| языком)?$`,
  `^на каком уровне (?:вы )?владеете ${LANG}(?: языком)?$`,
  `^what is your (?:level of )?${LANG}(?: level)?$`,
  `^what is your ${LANG} (?:language )?level$`,
].map((source) => new RegExp(source, 'u'));

const normalized = (sentence: string): string =>
  sentence
    .toLocaleLowerCase('ru-RU')
    .replaceAll('ё', 'е')
    .replace(/[?.!…\s]+$/u, '')
    .replace(/\s+/gu, ' ')
    .replace(/,? пожалуйста,?/gu, '')
    .replace(LEAD_IN, '')
    .trim();

const matches = (patterns: readonly RegExp[], text: string) =>
  patterns.some((pattern) => pattern.test(text));

/** Годы считаются, только когда у каждого нужного места работы есть даты. */
const dated = (places: readonly WorkplaceSkills[]) =>
  places.length > 0 &&
  places.every(
    (place) =>
      monthIndex(place.startDate) !== null && (place.current || monthIndex(place.endDate) !== null),
  );

function years(count: number, question: string): string | null {
  if (count <= 0) return null;
  if (!/\p{Script=Cyrillic}/u.test(question)) return `${count} ${count === 1 ? 'year' : 'years'}`;
  return pluralRu(count, ['год', 'года', 'лет']);
}

/**
 * Только навык, прямо названный у мест работы. Если другое место навыков не заполняет или говорит
 * о навыке в тексте, число вышло бы заниженным — отвечает человек.
 */
function skillYears(skill: string, facts: AutoReplyFacts): number {
  const wanted = canonicalizeSkill(skill);
  const listed = facts.experience.filter((place) =>
    (place.skills ?? []).some(
      (item) => item.toLocaleLowerCase() === skill || canonicalizeSkill(item) === wanted,
    ),
  );
  const unsure = facts.experience.some(
    (place) => !listed.includes(place) && (!place.skills?.length || showsSkill(skill, place)),
  );
  if (unsure || !dated(listed)) return 0;
  return Number(skillYearAnswers([skill], listed, facts.now)[0]?.text ?? 0);
}

function languageLevel(question: string, facts: AutoReplyFacts): string | null {
  const known = facts.languages.filter((item) => item.name && item.cefr);
  const names = known.map((item) => item.name!.toLocaleLowerCase());
  if (new Set(names).size !== names.length) return null;
  const asked = [{ id: 'q', text: question, required: true, kind: 'text' as const }];
  return languageAnswers(asked, known)[0]?.text ?? null;
}

function answerTo(sentence: string, facts: AutoReplyFacts): string | null {
  const text = normalized(sentence);
  if (matches(PHONE, text)) return facts.phone?.trim() || null;
  if (matches(EMAIL, text)) return facts.email?.trim() || null;
  if (matches(TOTAL_YEARS, text)) {
    const total = dated(facts.experience) ? careerYears(facts.experience, facts.now) : 0;
    return contradictsYears(facts.statements, total) ? null : years(total, sentence);
  }
  for (const pattern of SKILL_YEARS) {
    const skill = pattern.exec(text)?.[1];
    if (skill) return years(skillYears(skill, facts), sentence);
  }
  return matches(LEVEL, text) ? languageLevel(sentence, facts) : null;
}

const sentences = (message: string): readonly string[] =>
  message
    .split(/\r?\n/u)
    .map((line) => line.replace(/^\s*(?:\d{1,2}[.)]|[-•*–])\s*/u, ''))
    .flatMap((line) => line.split(/(?<=[.!?…])\s+(?=\p{Lu})/u))
    .map((line) => line.trim())
    .filter(Boolean);

export function planAutoReply(
  messages: readonly ChatMessage[],
  facts: AutoReplyFacts,
): AutoReplyPlan | null {
  const pending = pendingChatQuestions(messages);
  if (!pending) return null;
  const since = messages.map((message) => message.from).lastIndexOf('candidate');
  const unanswered = messages.slice(since + 1);
  const asked = unanswered
    .flatMap((message) => sentences(message.text))
    .filter((sentence) => !COURTESY.test(sentence));
  const answers: AutoReplyAnswer[] = [];
  for (const question of asked) {
    const answer = answerTo(question, facts);
    if (answer === null) return null;
    answers.push({ question, answer });
  }
  if (answers.length === 0) return null;
  const text =
    answers.length === 1
      ? answers[0]!.answer
      : answers.map((item, index) => `${index + 1}. ${item.answer}`).join('\n');
  return {
    askedAt: pending.receivedAt,
    seenUntil: unanswered.at(-1)!.sentAt,
    text,
    answers,
  };
}
