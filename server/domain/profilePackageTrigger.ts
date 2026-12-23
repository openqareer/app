/**
 * Стоит ли собирать правки профиля из реплики. Собираем щедро: пустой ответ модели стоит долю цента и
 * карточки не даёт, пропущенный рассказ — потерянный факт. Длину ответа решает сам консультант.
 */
const STORY_CHARS = 120;
const SELF =
  /(?<!\p{L})(?:я|мы|меня|мне|мой|моя|моё|мои|моей|моём|в команде|добавь|запиши|внеси|дополни|i|we|my|our)(?!\p{L})/iu;
const PAST = /\p{L}{3,}(?:ал|ил|ел|ла|ли|лся|лась|ed)(?!\p{L})/iu;

const COURTESY =
  /^(?:(?:ок|окей|хорошо|ладно|понял[аи]?|понятно|ясно|ага|угу|спасибо|благодарю|отлично|супер|большое|ok|okay|thanks|thank you|great|got it|fine|sure)[\s,.!…)]*)+$/iu;

/** Так пишет работодатель. «Мои обязанности» и «собирал требования» — слова кандидата. */
const EMPLOYER_VOICE: readonly RegExp[] = [
  /(?<!\p{L})(?:мы ищем|приглашаем|в (?:нашу|нашей) команд|открыта вакансия|we are (?:looking for|hiring)|we're (?:looking for|hiring)|join (?:us|our))/iu,
  /(?<!\p{L})(?:требования|ожидаем от вас|мы жд[её]м|вы нам подойд[её]те|requirements|qualifications|you have)\s*:/iu,
  /(?<!\p{L})(?:мы предлагаем|что мы предлагаем|условия\s*:|we offer|what we offer|benefits\s*:)/iu,
  /(?<!\p{L})(?:вам предстоит|вы будете|ваши задачи|чем предстоит заниматься|you will|you'll|what you.ll do)/iu,
  /(?<!\p{L})(?:будет плюсом|nice to have|send your (?:cv|resume)|присылайте резюме|приложить резюме)/iu,
];
const FIRST_PERSON = /(?<!\p{L})(?:я|i|i've|i'm)(?!\p{L})/iu;

/** «Ок», «спасибо»: реплика ничего не сообщает и ответом на вопрос не считается. */
export const isCourtesy = (message: string): boolean => COURTESY.test(message.trim());

/** Вставленный текст вакансии. Рассказчик от первого лица должен звучать работодателем явнее. */
export const isPastedVacancy = (message: string): boolean =>
  EMPLOYER_VOICE.filter((mark) => mark.test(message)).length >=
  (FIRST_PERSON.test(message) ? 3 : 2);

export function tellsAboutSelf(message: string): boolean {
  if (isCourtesy(message) || isPastedVacancy(message)) return false;
  const told = message
    .trim()
    .split(/(?<=[.!?])\s+/u)
    .filter((part) => !part.endsWith('?'))
    .join(' ');
  if (told.length >= STORY_CHARS) return true;
  return told.length >= 6 && (/\d/u.test(told) || SELF.test(told) || PAST.test(told));
}
