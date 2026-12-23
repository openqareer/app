/**
 * Стоит ли спрашивать модель о правках: рассказ о работе — да, вопрос консультанту — нет.
 * Ошибка в сторону «да» стоит долю цента, в сторону «нет» — потерянный факт.
 */
const STORY_CHARS = 120;
const SELF =
  /(?:^|[^\p{L}])(?:я|мы|у меня|у нас|мой|моя|моё|мои|моей|моём|в команде|добавь|запиши|внеси|дополни|i|we|my|our)(?=$|[^\p{L}])/iu;
const PAST = /\p{L}{3,}(?:ал|ил|ел|ла|ли|лся|лась|ed)(?=$|[^\p{L}])/iu;

const COURTESY =
  /^(?:(?:ок|окей|хорошо|ладно|понял[аи]?|понятно|ясно|ага|угу|спасибо|благодарю|отлично|супер|большое|ok|okay|thanks|thank you|great|got it|fine|sure)[\s,.!…)]*)+$/iu;

/** «Ок», «спасибо»: реплика ничего не сообщает и ответом на вопрос не считается. */
export const isCourtesy = (message: string): boolean => COURTESY.test(message.trim());

export function tellsAboutWork(message: string): boolean {
  const text = message.trim();
  const statements = text
    .split(/(?<=[.!?])\s+/u)
    .filter((part) => !part.endsWith('?'))
    .join(' ');
  if (statements.length >= STORY_CHARS) return true;
  if (statements.length < 6) return false;
  return /\d/u.test(statements) || SELF.test(statements) || PAST.test(statements);
}
