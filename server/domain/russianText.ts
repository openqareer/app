import type { CandidateGender } from '../../shared/candidateGender';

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

/** О себе: после «я» или с начала фразы и пункта списка; иначе род у глагола чужой («команда построила»). */
const firstPerson = (verbs: string): string =>
  `${START}я(?:\\s+[\\p{L}\\p{N}-]+){0,5}?\\s+(?:${verbs})${END}|(?:^|[.!?…:]\\s+)[-–—•*\\s]*(?:${verbs})${END}`;
/** Краткое прилагательное — о себе после «буду», «могу быть» и в начале фразы. */
const ownTrait = (traits: string): string =>
  `${START}(?:я|буду|могу\\s+быть|всегда)\\s+(?:очень\\s+)?(?:${traits})${END}|(?:^|[.!?…]\\s+)(?:${traits})${END}`;
const MALE_SPEECH = new RegExp(`${firstPerson(MALE_VERB)}|${ownTrait(MALE_TRAIT)}`, 'imu');
const FEMALE_SPEECH = new RegExp(`${firstPerson(FEMALE_VERB)}|${ownTrait(FEMALE_TRAIT)}`, 'imu');

const QUOTED = /«[^»\n]*»|“[^”\n]*”|„[^“\n]*“|"[^"\n]*"/gu;

/** Без цитат и названий: «Ты и Компания» — не обращение. */
function withoutNames(text: string, names: readonly string[]): string {
  return names
    .filter((name) => name.trim().length > 1)
    .reduce((rest, name) => rest.split(name).join(' '), text.replace(QUOTED, '«»'));
}

/** Как человек пишет о себе в профиле; обе формы вперемешку или ни одной — ответа нет. */
export function genderFromOwnWords(lines: readonly string[]): CandidateGender | undefined {
  const text = withoutNames(lines.join('\n'), []);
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
const GROWN_AFTER = new RegExp(`${START}(вырос|выросла)${END}([^.!?,;:\\n]{0,60}?)${START}(${GROWN})${END}`, 'giu');
/** «Вырос в большую команду»: предлог относится к самому слову. */
const INTO = new RegExp(`${START}(?:в|во|на|за|через)\\s+(?:\\p{L}+[ую]ю\\s+)*$`, 'iu');
/** «Выросла прибыль» верно, «выросла выручку» нет. */
const SAME_FORM = new Set(['прибыль', 'рентабельность', 'производительность', 'эффективность', 'доходность']);

/** «Выросла рентабельность и сократила закрытие месяца»: у второго глагола потерялось «я». */
const GROWN_THEN_ACTED = new RegExp(
  `${START}(?:вырос(?:ла)?)\\s+(?:прибыль|рентабельность|выручка|доля|маржа|конверсия|оборот|доход|производительность|эффективность)${END}[^.!?,;:\\n]{0,80}\\sи\\s+(?:${MALE_VERB}|${FEMALE_VERB})${END}`,
  'iu',
);

/** «Я вырос с команды в 6 инженеров до 45»: выросла команда, а не кандидат. */
const GROWN_FROM_TEAM = new RegExp(`(?:^|[.!?:]\\s+|${START}(?:в|во|на)\\s+«»\\s+|${START}я\\s+)[-–—•*\\s]*(?:вырос|выросла)\\s+с\\s+(?:команды|отдела|штата)${END}`, 'imu');

function takesObject(verb: string, between: string, object: string): boolean {
  if (INTO.test(between)) return false;
  return !(verb.toLocaleLowerCase('ru') === 'выросла' && SAME_FORM.has(object.toLocaleLowerCase('ru')));
}

function growsObject(text: string): boolean {
  if (GROWN_THEN_ACTED.test(text) || GROWN_FROM_TEAM.test(text)) return true;
  return [...text.matchAll(GROWN_AFTER)].some(([, verb = '', between = '', object = '']) => takesObject(verb, between, object));
}

/** «Вырос с команды в 6 инженеров до 45» — «вырастил команду с 6 инженеров до 45». */
const TEAM_FROM_TO = new RegExp(`${START}(?<!компания\\s+|команда\\s+|(?<!(?:в|во|на)\\s+«[^»]*)»\\s+)(вырос|выросла)\\s+с\\s+команды\\s+(?:в|из)\\s+(\\d+(?:\\s+\\p{L}+)?)\\s+до${END}`, 'giu');

/** «Вырос выручку» — «увеличил выручку»: смысл тот же, глагол верный. */
function withRightGrowth(text: string): string {
  const team = text.replace(TEAM_FROM_TO, (_whole, verb: string, size: string) =>
    `${verb.toLocaleLowerCase('ru') === 'выросла' ? 'вырастила' : 'вырастил'} команду с ${size} до`);
  return team.replace(GROWN_AFTER, (whole, verb: string, between: string, object: string) => {
    if (!takesObject(verb, between, object)) return whole;
    const right = verb.toLocaleLowerCase('ru') === 'выросла' ? 'увеличила' : 'увеличил';
    return `${/^\p{Lu}/u.test(verb) ? right.charAt(0).toLocaleUpperCase('ru') + right.slice(1) : right}${between}${object}`;
  });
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
  female: { рад: 'рада', признателен: 'признательна', благодарен: 'благодарна', полезен: 'полезна' },
  male: { рада: 'рад', признательна: 'признателен', благодарна: 'благодарен', полезна: 'полезен' },
};
const PROMISES: Readonly<Record<string, string>> = {
  обсудить: 'обсужу', рассказать: 'расскажу', ответить: 'отвечу', пообщаться: 'пообщаюсь', поговорить: 'поговорю',
  познакомиться: 'познакомлюсь', встретиться: 'встречусь', созвониться: 'созвонюсь', поделиться: 'поделюсь', показать: 'покажу',
};
const COURTESY = new RegExp(`${START}(буду|могу быть|мог(?:у|ла)? бы быть)(\\s+(?:очень\\s+)?)(рад|рада|признателен|признательна|благодарен|благодарна|полезен|полезна)${END}`, 'giu');
const GLAD_TO = new RegExp(`${START}(б|Б)уду\\s+(?:очень\\s+)?(?:рад|рада)\\s+(${Object.keys(PROMISES).join('|')})${END}`, 'gu');
const THANKFUL_IF = new RegExp(`${START}(б|Б)уду\\s+(?:очень\\s+)?(?:призна\\p{L}+|благодар\\p{L}+),?\\s+если${END}`, 'gu');
const USEFUL = new RegExp(`${START}могу быть (?:полезен|полезна)${END}`, 'giu');

const cased = (letter: string, text: string): string => (letter === 'Б' ? text : text.charAt(0).toLocaleLowerCase('ru') + text.slice(1));

/** «С удовольствием обсудлю»: GLM ошибается в этой форме (замер 25.12). */
const MISSPELT_DISCUSS = new RegExp(`${START}обсудлю${END}`, 'gu');

/**
 * Что правится без модели: концовки из образца — в роде кандидата, а без рода — без него; «вырос выручку»;
 * «обсудлю». Остальное — повод спросить следующую модель.
 */
export function withFixedRussian(raw: string, gender: CandidateGender | undefined): string {
  const body = withRightGrowth(raw.replace(MISSPELT_DISCUSS, 'обсужу'));
  if (gender) {
    return body.replace(COURTESY, (_whole, verb: string, gap: string, trait: string) =>
      `${verb}${gap}${TRAITS[gender][trait.toLocaleLowerCase('ru')] ?? trait}`);
  }
  return body
    .replace(GLAD_TO, (_whole, letter: string, verb: string) => cased(letter, `С удовольствием ${PROMISES[verb] ?? verb}`))
    .replace(THANKFUL_IF, (_whole, letter: string) => cased(letter, 'Заранее спасибо, если'))
    .replace(USEFUL, 'могу помочь');
}
