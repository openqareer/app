import { unbackedLetterNumbers, unbackedLetterTransitions } from './letterModelGate';

/**
 * B1012: заверение «сведения верны» относится и к письму, которое кандидат мог не читать. Чужие компании,
 * числа и места не пропускает проверка при написании (`reviewLetterBody`); здесь — то, чего она не
 * сверяет: должности, числа прописью и работа в компании самой вакансии. Сомнение — не отказ от письма,
 * а вопрос кандидату.
 */
export interface LetterTruthSources {
  /** Подтверждённые строки профиля. */
  readonly candidate: readonly string[];
  /** Название, компания и навыки вакансии. */
  readonly vacancy: readonly string[];
  readonly title?: string;
  readonly company?: string;
}

const NUMBER_WORDS: readonly (readonly [number, string])[] = [
  [2, 'два|две|двух|двум|двумя|two'],
  [3, 'три|тр[её]х|тр[её]м|тремя|three'],
  [4, 'четыре|четыр[её]х|четыр[её]м|четырьмя|four'],
  [5, 'пять|пяти|пятью|five'],
  [6, 'шесть|шести|шестью|six'],
  [7, 'семь|семи|seven'],
  [8, 'восемь|восьми|eight'],
  [9, 'девять|девяти|nine'],
  [10, 'десять|десяти|десятью|ten'],
  [11, 'одиннадцат[ьи]|eleven'],
  [12, 'двенадцат[ьи]|twelve'],
  [15, 'пятнадцат[ьи]|fifteen'],
  [20, 'двадцат[ьи]|twenty'],
  [30, 'тридцат[ьи]|thirty'],
  [40, 'сорока?|forty'],
  [50, 'пятьдесят|пятидесяти|fifty'],
  [100, 'сто|ста|hundred'],
];
const WRITTEN: readonly (readonly [RegExp, string])[] = NUMBER_WORDS.map(([value, words]) => [
  new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, 'giu'),
  String(value),
]);
const TENS_AND_UNIT = /(?<!\d)([2-5]0)[ -]([2-9])(?![\d.,%])/gu;

/** «Двадцать пять человек» — такое же утверждение, как «25 человек». */
const withDigits = (text: string): string =>
  WRITTEN.reduce((rest, [pattern, digits]) => rest.replace(pattern, digits), text).replace(
    TENS_AND_UNIT,
    (_, tens: string, unit: string) => String(Number(tens) + Number(unit)),
  );

/** Должность в письме и чем она подтверждается в профиле: по-русски и по-английски. */
const ROLES: readonly { readonly said: RegExp; readonly backed: RegExp }[] = [
  [/(?<!\p{L})(?:C[EITOFP]O|chief \p{L}+ officer|(?:генеральн|техническ|финансов|операционн|исполнительн)\p{L}* директор\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:vice[ -]president|S?VP|вице-президент\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:(?:co-?)?founder|(?:со)?основател\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:director|директор\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:head of|head(?= \p{Lu})|руководител\p{L}*|начальник\p{L}*)(?!\p{L})/iu],
  [
    /(?<!\p{L})(?:manager|менеджер\p{L}*)(?!\p{L})/iu,
    /(?<!\p{L})(?:manager|менеджер\p{L}*|head of|руководител\p{L}*|начальник\p{L}*)(?!\p{L})/iu,
  ],
  [/(?<!\p{L})(?:(?:team|tech|technical) lead(?:er)?|тимлид\p{L}*|техлид\p{L}*|лид(?:а|ом)?)(?!\p{L})/iu],
  [/(?<!\p{L})(?:architect|архитектор\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:engineer|инженер\p{L}*)(?!\p{L})/iu],
  [
    /(?<!\p{L})(?:developer|разработчик\p{L}*|программист\p{L}*)(?!\p{L})/iu,
    /(?<!\p{L})(?:developer|разработчик\p{L}*|программист\p{L}*|software engineer)(?!\p{L})/iu,
  ],
  [/(?<!\p{L})(?:analyst|аналитик\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:consultant|консультант\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:partner|партн[её]р(?:а|ом)?)(?!\p{L})/iu],
].map(([said, backed]) => ({ said: said!, backed: backed ?? said! }));

const DENIED = /(?:^|[\s,:])(?:не|нет|not|never)\s/iu;

const withoutNames = (sentence: string, names: readonly string[]): string =>
  names.filter(Boolean).reduce((rest, name) => rest.split(name).join(' '), sentence);

const PAST_WORK =
  /(?<!\p{L})(?:работа(?:л|ла|ю|в)|руковод(?:ил|ила|жу)|возглав(?:ил|ила|лял|ляла|ляю)|трудил(?:ся|ась)|worked|work(?:ing)? (?:at|for|with)|led|managed|headed|joined|served)(?!\p{L})/iu;

const sentences = (text: string): readonly string[] =>
  text.split(/(?<=[.!?…])\s+|\n+/u).map((part) => part.trim()).filter(Boolean);

/** Должность, которой в профиле нет. Название самой вакансии кандидат цитирует, а не присваивает. */
function hasForeignRole(body: string, { candidate, title, company }: LetterTruthSources): boolean {
  const own = candidate.filter((line) => !DENIED.test(line)).join('\n');
  return sentences(body).some((sentence) => {
    const text = withoutNames(sentence, [title ?? '', company ?? '']);
    return ROLES.some(({ said, backed }) => said.test(text) && !backed.test(own));
  });
}

/** «Работал в компании вакансии»: имя подтверждает вакансия, а работу там — только профиль. */
function claimsWorkThere(body: string, { candidate, company = '' }: LetterTruthSources): boolean {
  const name = company.trim().toLocaleLowerCase();
  if (!name || candidate.some((line) => line.toLocaleLowerCase().includes(name))) return false;
  return sentences(body).some((sentence) => sentence.toLocaleLowerCase().includes(name) && PAST_WORK.test(sentence));
}

/** Всё, что сверяется по профилю, в письме на месте; `false` — верность сведений решает кандидат. */
export function isLetterFactual(body: string, sources: LetterTruthSources): boolean {
  if (!body.trim() || sources.candidate.length === 0) return false;
  const own = sources.candidate.map(withDigits);
  const vacancy = sources.vacancy.map(withDigits);
  const text = withDigits(body);
  return (
    unbackedLetterNumbers(text, own, vacancy).length === 0 &&
    unbackedLetterTransitions(text, own, vacancy).length === 0 &&
    !hasForeignRole(body, sources) &&
    !claimsWorkThere(body, sources)
  );
}
