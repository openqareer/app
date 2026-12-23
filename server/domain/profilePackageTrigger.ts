/**
 * Два разных решения по реплике кандидата. Собирать ли пакет правок: рядом с ответом это стоит долю
 * цента, поэтому щедро. Укорачивать ли ответ: только на рассказе без просьбы и вопроса — ошибка здесь
 * стоит кандидату самого ответа, поэтому любое сомнение означает полный ответ.
 */
export interface ProfileTurn {
  /** Собрать пакет правок из этой реплики. */
  readonly collects: boolean;
  /** Ответить коротко: сказанное уже разбирает карточка. */
  readonly brief: boolean;
}

const STORY_CHARS = 120;
/** Длиннее — уже рассказ: слова «отклик» и «собеседование» в нём могут быть о самой работе. */
const TOPIC_CHARS = 400;
const word = (source: string): RegExp =>
  new RegExp(`(?<![\\p{L}])(?:${source})(?![\\p{L}])`, 'iu');
/** В начале предложения, после «привет», «теперь», «пожалуйста». */
const opening = (source: string): RegExp =>
  new RegExp(
    `(?:^|[.!?…:;\\n]\\s*)(?:[«"“•—-]\\s*)?(?:(?:привет|здравствуйте|добрый день|теперь|а|и|ещё|еще|тогда|потом|hi|hello|hey|now|also|then|so|and|ok|okay|thanks|please|пожалуйста)[\\s,!.]+)*(?:${source})(?![\\p{L}])`,
    'iu',
  );

const SELF = word(
  'я|мы|у меня|у нас|мой|моя|моё|мои|моей|моём|в команде|добавь|запиши|внеси|дополни|i|we|my|our',
);
const SELF_SUBJECT = word("я|мы|у меня|у нас|в команде|i|we|i've|i'm|we've");
const PAST = /\p{L}{3,}(?:ал|ил|ел|ла|ли|лся|лась|ed)(?=$|[^\p{L}])/iu;

const ASK_VERB = word(
  '(?:помоги|подготовь|дай|перечисли|подбери|посоветуй|подскажи|расскажи|объясни|поясни|сравни|найди|поищи|покажи|проверь|оцени|разбери|порекомендуй|придумай|переведи|сократи|укороти|улучши|ответь|посмотри|глянь|назови|спланируй|распиши|опиши|посчитай|рассчитай|прикинь|выбери|определи|потренируй|проведи|задай|скажи|продолжи|научи|отправь|откликнись|дайте|давай)(?:те)?',
);
const ASK_VERB_EN = opening(
  "help|give|list|compare|find|show|explain|tell|prepare|review|check|recommend|suggest|translate|shorten|improve|practi[cs]e|let's|draft|write|make|create|plan|search|need|respond|reply|turn",
);
/** «Напишите», «проверьте»: любая вежливая просьба в начале предложения. */
const POLITE = opening('\\p{L}{3,}(?:йте|ите|ьте)');
const WRITE_VERB = word(
  '(?:напиши|пиши|составь|сделай|собери|предложи|сформулируй|перепиши|оформи|исправь|обнови)(?:те)?',
);
const PROFILE_OBJECT = /профил|резюме|раздел|о себе|навык|опыт|проект/iu;
const WANT = word(
  "(?:хочу|хотел|хотела|хотелось) (?:бы )?(?:по|разо|об|уз|под|напис|состав|сравн|получить|посмотреть|спросить|чтобы)\\p{L}*|мне (?:\\p{L}+ )?(?:нуж(?:ен|на|ны|но)|надо)(?! был)|(?:не знаю|не понимаю|непонятно),? (?:как|что|какой|какую|какие|куда|стоит|с чего|чем)|можешь|можете|сможешь|сможете|could you|can you|would you|will you|i need|i want you|i(?:'d| would) like (?:you|to (?:know|understand|see|practi[cs]e|prepare))|please|пожалуйста|что думаешь|как думаешь|что делать|как лучше|с чего начать|что ответить|стоит ли|(?:как|куда|что|чем|где) (?:мне )?(?:лучше )?(?!с?казать|рассказать)\\p{L}+(?:ть|ти|чь)(?:ся)?|how (?:do|should|can|would) i|what (?:should|can|do) i",
);
const QUESTION_WORD = opening(
  "что|чем|как|какой|какая|какое|какие|какую|каких|почему|зачем|сколько|куда|кому|можно|нужно ли|есть ли|с чего|нуж(?:ен|на|ны|но)|надо|how|what(?! i )|which|why|where|should|can|could|do you|is it|are there",
);
/** Поиск работы, а не сама работа: коротко сказанное об этом ждёт совета. */
const JOB_SEARCH =
  /письм|сопровод|отклик|собеседован|интервью|оффер|отказ(?:а|о|у|ы|ом|али|ал)?(?!\p{L})|ваканси|рекрут[её]р|нанимающ|торг(?:а|у|ов)|план(?:а|у|ом)? (?:поиск|действ|на )|поиск\p{L}* работ|ищу|искать работ|увол|уйти|выгор|(?<!\p{L})quit|burn(?:ed|t) out|(?:смени|поменя)ть работ|выбира[юе]|сомнева|(?<!\p{L})между(?!\p{L})|cover letter|(?<!\p{L})letter|interview|(?<!\p{L})offer(?!ed)|reject|vacanc|recruiter|hiring manager|job search|looking for (?:a )?(?:job|work|role)|application/iu;
/** Что человек делал на работе. Без этого реплика не рассказ: «я бы убрал второй абзац». */
const WORK_FACT =
  /(?<!\p{L})(?:руковод|руковож|управля|обучил|обучаю|запустил|постро|создал|внедрил|сократил|увелич|поднял|снизил|вывел|настроил|наладил|разработал|организова|отвечаю за|отвечал|веду|в[её]л(?:а)?(?!\p{L})|закрываю|закрыл|продава|продал|собрал|основал|основател|открыл|работаю|работал|проработал|перев[её]л(?:а)?(?!\p{L})|пров[её]л(?:а)?(?!\p{L})|ускорил|удвоил|наня(?:л|ла)(?!\p{L})|выпустил|выполнял|оформля|обслужива|повысил|в команде|подчин|\d+ (?:человек|people)|сотрудник|led|managed?(?!\p{L})|built|launched|run|ran|saved|increased|reduced|trained|worked|founded|hired)/iu;
/** «Добавь в навыки Python»: просьба к профилю, её выполняет пакет. */
const PROFILE_COMMAND = word('(?:добавь|запиши|внеси|дополни|заведи|укажи|размести)(?:те)?');
const VACANCY_PARTS: readonly RegExp[] = [
  /(?:требования|ожидаем от|что мы жд[её]м|вы нам подойд[её]те|requirements|qualifications|what you bring|who you are)/iu,
  /(?:обязанности|чем (?:предстоит )?заниматься|что (?:нужно|предстоит|надо) делать|ваши задачи|responsibilities|what you.ll do|your role)/iu,
  /(?:мы предлагаем|условия\s*:|we offer|benefits\s*:|what we offer)/iu,
  /(?:мы ищем|в поиске|открыта вакансия|ищем в команду|we are looking for|we're looking for|we are hiring)/iu,
  /(?:будет плюсом|nice to have|will be a plus)/iu,
];
const VACANCY_PARTS_MIN = 2;

const COURTESY =
  /^(?:(?:ок|окей|хорошо|ладно|понял[аи]?|понятно|ясно|ага|угу|спасибо|благодарю|отлично|супер|большое|ok|okay|thanks|thank you|great|got it|fine|sure)[\s,.!…)]*)+$/iu;

/** «Ок», «спасибо»: реплика ничего не сообщает и ответом на вопрос не считается. */
export const isCourtesy = (message: string): boolean => COURTESY.test(message.trim());

/** Вставленный текст вакансии: слова работодателя, а не кандидата. */
export const isPastedVacancy = (message: string): boolean =>
  VACANCY_PARTS.filter((part) => part.test(message)).length >= VACANCY_PARTS_MIN;

const sentencesOf = (text: string): string[] => text.split(/(?<=[.!?…])\s+|\n+/u).filter(Boolean);

const asksDirectly = (sentence: string): boolean =>
  sentence.includes('?') ||
  [ASK_VERB, ASK_VERB_EN, POLITE, WANT, QUESTION_WORD].some((pattern) => pattern.test(sentence));

/** «Предложи раздел „О себе“» после рассказа — просьба к профилю: её выполняет пакет. */
const asksForProfile = (sentence: string): boolean =>
  WRITE_VERB.test(sentence) && PROFILE_OBJECT.test(sentence);

/** Кандидат ждёт ответа: спросил, попросил или коротко сказал о поиске работы. */
export function expectsAnswer(message: string): boolean {
  const text = message.trim();
  if (isPastedVacancy(text)) return true;
  if (text.length < TOPIC_CHARS && JOB_SEARCH.test(text)) return true;
  const sentences = sentencesOf(text);
  if (sentences.some(asksDirectly)) return true;
  const told = sentences.filter((sentence) => !WRITE_VERB.test(sentence)).join(' ');
  return sentences.some(
    (sentence) =>
      WRITE_VERB.test(sentence) && !(asksForProfile(sentence) && told.length >= STORY_CHARS),
  );
}

function tellsAboutWork(text: string): boolean {
  if (text.length >= STORY_CHARS) return true;
  if (text.length < 6) return false;
  return /\d/u.test(text) || SELF.test(text) || PAST.test(text);
}

/** Факт о себе рядом с просьбой: «…и добавь, что я говорю по-английски». */
function tellsBesideRequest(text: string): boolean {
  return sentencesOf(text)
    .flatMap((sentence) => sentence.split(/[,;:?]\s*|\s(?:и|and)\s/u))
    .map((clause) => clause.replace(/^(?:что|that)\s+/iu, ''))
    .filter((clause) => !asksDirectly(clause) && !JOB_SEARCH.test(clause))
    .some((clause) => SELF_SUBJECT.test(clause) || (/\d/u.test(clause) && PAST.test(clause)));
}

/** `answersPackage` — консультант ждёт ответа на свой вопрос о прежнем пакете. */
export function profileTurn(message: string, answersPackage = false): ProfileTurn {
  const text = message.trim();
  if (isPastedVacancy(text) || isCourtesy(text)) return { collects: false, brief: false };
  if (expectsAnswer(text)) return { collects: tellsBesideRequest(text), brief: false };
  if (answersPackage) return { collects: true, brief: true };
  const collects = tellsAboutWork(text);
  const story =
    WORK_FACT.test(text) || (PROFILE_COMMAND.test(text) && PROFILE_OBJECT.test(text));
  return { collects, brief: collects && story };
}
