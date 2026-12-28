import type { CandidateGender } from '../../shared/candidateGender';
import { PERSON_FIRST_NAMES } from '../../shared/personFirstNames';

/**
 * B981: три ошибки моделей в русских письмах и сообщениях — чужой род («Буду рад» от женщины), «вы»
 * вместе с «ты» и «вырос выручку». Замер 25.12: род 4 из 20 сообщений, обращение 2 из 20, «вырос» 2 из 30.
 */
export const RUSSIAN_TEXT_RULES = ['ru_gender', 'ru_address', 'ru_growth'] as const;
export type RussianTextRule = (typeof RUSSIAN_TEXT_RULES)[number];

const START = '(?<![\\p{L}\\p{N}])';
const END = '(?![\\p{L}\\p{N}])';

/** Действия, о которых пишут от первого лица; «выросла выручка» и «снизилась доля» сюда не входят. */
const REGULAR_STEMS = [
  'руководи', 'управля', 'отвеча', 'внедри', 'запусти', 'созда', 'построи', 'выстрои', 'выстраива', 'увеличи',
  'сократи', 'снизи', 'повыси', 'улучши', 'ускори', 'разработа', 'организова', 'обеспечи', 'настрои', 'курирова',
  'возглави', 'возглавля', 'подня', 'наня', 'собра', 'вырасти', 'автоматизирова', 'подготови', 'обучи', 'работа',
  'реализова', 'участвова', 'сформирова', 'координирова', 'спроектирова', 'выполни', 'откликну', 'узна', 'увиде', 'хоте',
].join('|');
const REGULAR = `(?:${REGULAR_STEMS})л`;
const MALE_VERB = `${REGULAR}|(?:пере|при|про|вы)?в[её]л|привл[её]к|помог|достиг|приш[её]л|переш[её]л|занимался`;
const FEMALE_VERB = `${REGULAR}а|(?:пере|при|про|вы)?вела|привлекла|помогла|достигла|пришла|перешла|занималась`;
const MALE_TRAIT = 'рад|готов|уверен|признателен|благодарен|полезен';
const FEMALE_TRAIT = 'рада|готова|уверена|признательна|благодарна|полезна';
/** «Помогла автоматизация», «Готова отчётность»: сделал не кандидат, подлежащее стоит следом. */
const NOT_ITS_SUBJECT =
  '(?!\\s+(?!\\p{L}+(?:ться|тись)(?![\\p{L}]))\\p{L}{3,}(?:а|я|ость)(?![\\p{L}]))' +
  // «Помогла и поддержка собственников»; «помогла и построила», «рада и готова» — всё ещё о себе.
  '(?!\\s+и\\s+(?!(?:\\p{L}+(?:ла|лась|на|ться|тись)|рада|готова)(?![\\p{L}]))\\p{L}{3,}(?:а|я|ость)(?![\\p{L}]))';

/** О себе: после «я» или с начала фразы и пункта списка; иначе род у глагола чужой («команда построила»). */
const firstPerson = (verbs: string): string =>
  `${START}я(?:\\s+[\\p{L}\\p{N}-]+){0,5}?\\s+(?:${verbs})${END}|(?:^|[.!?…:]\\s+)[-–—•*\\s]*(?:${verbs})${END}${NOT_ITS_SUBJECT}`;
/** Краткое прилагательное — о себе после «буду», «могу быть» и в начале фразы. */
const ownTrait = (traits: string): string =>
  `${START}(?:я|буду|могу\\s+быть|всегда)\\s+(?:очень\\s+)?(?:${traits})${END}|(?:^|[.!?…]\\s+)(?:${traits})${END}${NOT_ITS_SUBJECT}`;
const MALE_SPEECH = new RegExp(`${firstPerson(MALE_VERB)}|${ownTrait(MALE_TRAIT)}`, 'imu');
const FEMALE_SPEECH = new RegExp(`${firstPerson(FEMALE_VERB)}|${ownTrait(FEMALE_TRAIT)}`, 'imu');

const QUOTED = /«[^»\n]*»|“[^”\n]*”|„[^“\n]*“|"[^"\n]*"/gu;

/** Без цитат и названий: «Ты и Компания» — не обращение. */
function withoutNames(text: string, names: readonly string[]): string {
  return names
    .filter((name) => name.trim().length > 1)
    .reduce((rest, name) => rest.split(name).join(' '), text.replace(QUOTED, '«»'));
}

/** Строка о другом человеке или отзыв: «руководила отделом Анна», «Он помог нам». */
function aboutSomeoneElse(line: string): boolean {
  if (/(?<![\p{L}\p{N}])(?:он|она|его|её|ему|ей|нам|нами)(?![\p{L}\p{N}])/iu.test(line)) return true;
  return (line.match(/\p{Lu}\p{Ll}+/gu) ?? []).some((word) => PERSON_FIRST_NAMES.has(word));
}

/** Как человек пишет о себе в профиле; обе формы вперемешку или ни одной — ответа нет, решает имя. */
export function genderFromOwnWords(lines: readonly string[]): CandidateGender | undefined {
  const own = lines.flatMap((text) => text.split(/\n|(?<=[.!?])\s+/u)).filter((line) => !aboutSomeoneElse(line));
  const text = withoutNames(own.join('\n'), []);
  const [male, female] = [MALE_SPEECH.test(text), FEMALE_SPEECH.test(text)];
  if (male === female) return undefined;
  return male ? 'male' : 'female';
}

function wrongGender(text: string, gender: CandidateGender | undefined): boolean {
  return (gender !== 'male' && MALE_SPEECH.test(text)) || (gender !== 'female' && FEMALE_SPEECH.test(text));
}

const FORMAL = new RegExp(`${START}(?:вы|вас|вам|вами|ваш\\p{L}{0,3}|здравствуйте|(?:подскаж|расскаж|посовету|напиш|поделит)[ие]те(?:сь)?)${END}`, 'iu');
/** «Подскажешь», «поделишься»; «лишь» и «брешь» — не глаголы. */
const INFORMAL_VERB = `(?!(?:лишь|брешь)${END})\\p{L}{2,}[её]шь(?:ся)?|(?!лишь${END})\\p{L}{2,}ишь(?:ся)?`;
const INFORMAL = new RegExp(
  `${START}(?:ты|тебя|тебе|тобой|тобою|тво(?:й|я|[её]|и|его|ей|ему|их|им|ими|[её]м|ю)|здравствуй|подскажи|расскажи|посоветуй|напиши|${INFORMAL_VERB})${END}`,
  'iu',
);

/** Что «вырастили», а не что «выросло»: у этих слов винительный падеж виден. */
const GROWN = 'выручку|прибыль|команду|долю|маржу|аудиторию|базу|рентабельность|конверсию|производительность|эффективность|доходность';
/** Дополнение сразу после «вырос», между ними — только определение: «вырос на 40% и поднял маржу» верно. */
const GROWN_AFTER = new RegExp(`${START}(вырос|выросла)((?:\\s+с\\s+командой)?(?:\\s+\\p{L}+[ую]ю)?\\s+)(${GROWN})${END}`, 'giu');
/** «Выросла прибыль» верно, «выросла выручку» нет. */
const SAME_FORM = new Set(['прибыль', 'рентабельность', 'производительность', 'эффективность', 'доходность']);

/** «Выросла рентабельность и привлекла финансирование»: такое делает человек, у второго глагола потерялось «я». */
const HUMAN_VERB = '(?:руководи|управля|внедри|запусти|построи|выстрои|разработа|организова|возглави|наня|собра|обучи|привлек)ла';
const GROWN_THEN_ACTED = new RegExp(
  `${START}выросла\\s+(?:прибыль|рентабельность|выручка|доля|маржа|конверсия|производительность|эффективность)${END}[^.!?,;:\\n]{0,80}\\sи\\s+${HUMAN_VERB}${END}`,
  'iu',
);

/** Говорит о себе: начало фразы или пункта, «я», место работы в начале («В «Компании» вырос…»). */
const ABOUT_SELF = `((?:^|[.!?:]\\s+|${START}(?:в|во|на)\\s+«[^»\\n]*»\\s+|${START}я\\s+)[-–—•*\\s]*)`;
/** «Я вырос с команды в 6 инженеров до 45»: выросла команда, а не кандидат. */
const GROWN_FROM_TEAM = new RegExp(`${ABOUT_SELF}(?:вырос|выросла)\\s+с\\s+(?:команды|отдела|штата)${END}`, 'imu');
const TEAM_FROM_TO = new RegExp(`${ABOUT_SELF}(вырос|выросла)\\s+с\\s+команды\\s+(?:в|из)\\s+(\\d+(?:\\s+\\p{L}+)?)\\s+до${END}`, 'gimu');

const isCorrectGrowth = (verb: string, object: string): boolean =>
  verb.toLocaleLowerCase('ru') === 'выросла' && SAME_FORM.has(object.toLocaleLowerCase('ru'));

function growsObject(text: string): boolean {
  if (GROWN_THEN_ACTED.test(text) || GROWN_FROM_TEAM.test(text)) return true;
  return [...text.matchAll(GROWN_AFTER)].some(([, verb = '', , object = '']) => !isCorrectGrowth(verb, object));
}

/** Глагол в роде и с заглавной буквой прежнего: «Выросла» → «Увеличила». */
function insteadOfGrown(verb: string, masculine: string): string {
  const right = verb.toLocaleLowerCase('ru') === 'выросла' ? `${masculine}а` : masculine;
  return /^\p{Lu}/u.test(verb) ? right.charAt(0).toLocaleUpperCase('ru') + right.slice(1) : right;
}

/** «Вырос выручку» — «увеличил выручку», «вырос с команды в 6 до 45» — «вырастил команду с 6 до 45». */
function withRightGrowth(text: string): string {
  return text
    .replace(TEAM_FROM_TO, (_whole, before: string, verb: string, size: string) =>
      `${before}${insteadOfGrown(verb, 'вырастил')} команду с ${size} до`)
    .replace(GROWN_AFTER, (whole, verb: string, between: string, object: string) =>
      isCorrectGrowth(verb, object) ? whole : `${insteadOfGrown(verb, 'увеличил')}${between}${object}`);
}

export interface RussianTextContext {
  readonly gender?: CandidateGender;
  /** Компании, вакансии и имена: их слова — не слова кандидата. */
  readonly names?: readonly string[];
  /** `false` — оснований для «ты» нет (B753): тогда не подходит и текст целиком на «ты». */
  readonly informalAllowed?: boolean;
}

/** Какие из трёх ошибок есть в тексте; английский текст правила не трогает. */
export function russianTextProblems(body: string, { gender, names = [], informalAllowed = true }: RussianTextContext): RussianTextRule[] {
  const text = withoutNames(body, names);
  const found: readonly (readonly [RussianTextRule, boolean])[] = [
    ['ru_gender', wrongGender(text, gender)],
    ['ru_address', INFORMAL.test(text) && (!informalAllowed || FORMAL.test(text))],
    ['ru_growth', growsObject(text)],
  ];
  return found.filter(([, failed]) => failed).map(([rule]) => rule);
}

const TRAITS: Readonly<Record<CandidateGender, Readonly<Record<string, string>>>> = {
  female: { рад: 'рада', готов: 'готова', признателен: 'признательна', благодарен: 'благодарна', полезен: 'полезна' },
  male: { рада: 'рад', готова: 'готов', признательна: 'признателен', благодарна: 'благодарен', полезна: 'полезен' },
};
const PROMISES: Readonly<Record<string, string>> = {
  обсудить: 'обсужу', рассказать: 'расскажу', ответить: 'отвечу', пообщаться: 'пообщаюсь', поговорить: 'поговорю',
  познакомиться: 'познакомлюсь', встретиться: 'встречусь', созвониться: 'созвонюсь', поделиться: 'поделюсь', показать: 'покажу',
};
const OWN_TRAIT = 'рад|рада|готов|готова|признателен|признательна|благодарен|благодарна|полезен|полезна';
const COURTESY = new RegExp(`${START}(буду|могу быть|мог(?:у|ла)? бы быть)(\\s+(?:очень\\s+)?)(${OWN_TRAIT})(?:(\\s+и\\s+)(${OWN_TRAIT}))?${END}`, 'giu');
/** «…обсудить детали и рассказать о проектах»: одним глаголом ряд не исправить, фраза остаётся модели. */
const NO_SECOND_VERB = `(?![^.!?;\\n]*(?:,|\\s(?:и|или|а\\s+также))\\s+(?:(?:также|заодно|лично|\\p{L}+(?:о|ее))\\s+)?(?!\\p{L}+сть${END})\\p{L}+(?:ть|ться|ти|тись|чь)${END})`;
/** «Готов» без «буду» — о себе только в начале фразы, после «я», «всегда» или обращения: «команда готова обсудить» не трогаем. */
const OWN_READY = '(?:(?<=(?:^|[.!?…:,]\\s|(?<![\\p{L}\\p{N}])(?:[Яя]|[Вв]сегда)\\s)[-–—•*\\s]*)[Гг]отов(?:а)?)';
const GLAD_TO = new RegExp(`${START}([Бб]уду\\s+(?:очень\\s+)?(?:рад|рада|готов|готова)|${OWN_READY})\\s+(${Object.keys(PROMISES).join('|')})${END}${NO_SECOND_VERB}`, 'gmu');
const THANKFUL_IF = new RegExp(`${START}((?:я\\s+)?буду)\\s+(?:очень\\s+)?(?:призна\\p{L}+|благодар\\p{L}+),?\\s+если${END}`, 'giu');
/** «Полезен для команды», «полезен и интересен» заменой одного слова не исправить. */
const USEFUL = new RegExp(`${START}(могу) быть (?:полезен|полезна)${END}(?!\\s+(?:для|и|или)${END})`, 'giu');

/** Замена с заглавной буквой там же, где она была. */
const cased = (before: string, text: string): string =>
  /^\p{Lu}/u.test(before) ? text.charAt(0).toLocaleUpperCase('ru') + text.slice(1) : text;

/** «С удовольствием обсудлю»: GLM ошибается в этой форме (замер 25.12). */
const MISSPELT_DISCUSS = new RegExp(`${START}обсудлю${END}`, 'giu');

/** «Мог бы быть рад и готов» — весь ряд в роде кандидата. */
function inGender(gender: CandidateGender, verb: string, trait: string): string {
  const own = TRAITS[gender];
  const could = gender === 'female' ? 'могла' : 'мог';
  return `${verb.replace(/^мог(?:ла)?(?=\s)/iu, (word) => cased(word, could))}${own[trait.toLocaleLowerCase('ru')] ?? trait}`;
}

/**
 * Что правится без модели: концовки из образца — в роде кандидата, а без рода — без него; «вырос выручку»;
 * «обсудлю». Остальное — повод спросить следующую модель.
 */
export function withFixedRussian(raw: string, gender: CandidateGender | undefined): string {
  const body = withRightGrowth(raw.replace(MISSPELT_DISCUSS, (word) => cased(word, 'обсужу')));
  if (gender) {
    return body.replace(COURTESY, (_whole, verb: string, gap: string, trait: string, and = '', second = '') =>
      inGender(gender, `${verb}${gap}`, trait) + inGender(gender, and, second));
  }
  return body
    .replace(GLAD_TO, (_whole, before: string, verb: string) => cased(before, `с удовольствием ${PROMISES[verb] ?? verb}`))
    .replace(THANKFUL_IF, (_whole, before: string) => cased(before, 'заранее спасибо, если'))
    .replace(USEFUL, (_whole, before: string) => `${before} помочь`);
}
