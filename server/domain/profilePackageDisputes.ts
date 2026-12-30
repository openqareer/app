import type { PackageOutput } from './profilePackagePrompt';
import type { PackageRequest } from './profilePackageRequest';
import { sentencesOf } from './profilePackageSources';
import { quantityFacts, unsourcedQuantities } from './quantityFacts';

/**
 * B930: одно и то же в рассказе и в профиле названо разными числами. Пока кандидат не ответил, какое
 * верно, новое число в правки не идёт, а рост из двух чисел не складывается.
 */
export interface Dispute {
  readonly about: string;
  readonly said: string;
  readonly known: string;
  /** Прежнее число стоит в профиле, а не в самом рассказе. */
  readonly inProfile: boolean;
  /** О нём уже спросили: число по-прежнему не пишем, но второй раз не спрашиваем. */
  readonly asked?: boolean;
}

type Fact = ReturnType<typeof quantityFacts>[number];

const LABEL_MAX = 60;
const ASKED_MAX = 3;
const same = (left: Fact, right: Fact) =>
  left.value === right.value && left.percent === right.percent;
const holds = (text: string, fact: Fact) => quantityFacts(text).some((one) => same(one, fact));
const main = (text: string): Fact | undefined => quantityFacts(text)[0];

/** «Теперь 640», «не 480, а 640», «исправь на 640»: кандидат сам сказал, какое число верно. */
const CORRECTS =
  /(?<!\p{L})(?:теперь|исправь\p{L}*|поправь\p{L}*|обнови\p{L}*|актуальн\p{L}*|не\s[^,.;]{1,40},?\sа|now|correct|update|not\s[^,.;]{1,40}\sbut)(?!\p{L})/iu;
/** «Команда выросла до 15»: прежнее число тоже верно, просто раньше. «Упал на 12 %» сюда не входит. */
const GREW_TO =
  /(?<!\p{L})(?:стал[аио]?|became)(?!\p{L})[^\d.!?;]{0,30}$|(?<!\p{L})(?:вырос|увелич|расшир|поднял|снизил|упал|сократил|дов[её]л|grew|grown|grow|rose|increas|expand|rais|fell|reduc)\p{L}*[^.!?;]{0,80}(?<!\p{L})(?:до|to)\s+(?:\p{L}+\s+)?$/iu;
/** «Как в рассказе», «верна новая»: ответ без самого числа. Это вся реплика, а не слово в ней. */
const CHOOSES =
  /^\s*(?:(?:да|верн\p{L}*|правильн\p{L}*|актуальн\p{L}*|та|то|как|что|в|из|yes|it is|the|as)[\s,]+)*(?:рассказ\p{L}*|рассказал\p{L}*|нов(?:ая|ое|ый)|втор(?:ая|ое)|последн(?:яя|ее)|new one|latter|second one|i told you)(?:\s+(?:цифр\p{L}*|числ\p{L}*|вариант|верн\p{L}*|правильн\p{L}*))*\s*[.!]*\s*$/iu;
const NUMBER =
  /\$?\d+(?:[ \u00a0\u202f.,]\d+)*\+?(?:\s*(?:%|процент\p{L}*|percent|тыс\p{L}*|млн|млрд|миллион\p{L}*|миллиард\p{L}*|million|billion|[kmb](?!\p{L})))?/iu;
/** Между двумя числами одной фразы стоит «до» или «с 2024 года», а не другое дело через «и». */
const TREND =
  /^(?!.*(?<!\p{L})(?:и|and)(?!\p{L})).*(?:(?<!\p{L})(?:до|to|(?:с|since)\s+(?:19|20)\d{2})(?!\p{L})|→)/iu;
const YEAR = /^(?:19|20)\d{2}$/u;

const profileTexts = ({ about, places, projects }: PackageRequest): string[] => [
  ...about.map(({ text }) => text),
  ...places.flatMap((place) => [
    ...place.lines.map(({ text }) => text),
    ...(place.teamSize ? [String(place.teamSize)] : []),
  ]),
  ...projects.map(({ description }) => description),
];

const storyOf = ({ sentences }: PackageRequest): string =>
  sentences.map(({ text }) => text).join('\n');

/** Сказал ли кандидат сам, что число изменилось или прежнее неверно. */
function settles(text: string, now: Fact): boolean {
  if (CORRECTS.test(text)) return true;
  return [...text.matchAll(new RegExp(NUMBER.source, 'giu'))].some(
    (match) => holds(match[0], now) && GREW_TO.test(text.slice(0, match.index)),
  );
}

/** «SLA 92 %; SLA на уровне 97 %»: перед обоими числами стоит один показатель, а не глагол. */
function sameLabel(first: string, second: string): boolean {
  const label = (text: string) =>
    (text.toLocaleLowerCase('ru').match(/\p{L}{3,}/gu) ?? [])
      .filter((word) => !/^(?:уровн|около|более|почти|свыше|level|about|over|than)/u.test(word))
      .at(-1);
  const [one, other] = [label(first), label(second)];
  if (!one || !other || /(?:ил|ал|ел|ла|ли|ed)$/u.test(one)) return false;
  return one === other || (one.length > 5 && one.slice(0, -2) === other.slice(0, one.length - 2));
}

const FROM_TO = new RegExp(
  `(?<!\\p{L})(?:с|со|от|from)\\s+(${NUMBER.source})[^.!?;\\d]{0,30}?(?<!\\p{L})(?:до|to)\\s+(${NUMBER.source})`,
  'giu',
);
const digits = (number: string): string => number.replace(/[^\d.,]/gu, '').replace(/[.,]+$/u, '');
const growths = (text: string) =>
  [...text.matchAll(FROM_TO)].flatMap(([, start = '', end = '']) => {
    const fact = main(end);
    return fact ? [{ start: digits(start), end: end.trim(), fact }] : [];
  });

/** Спор назван отрезком «с 14 до 30 процентов»: спорит его итог, а не начало. */
const outcome = (number: string): string => growths(number)[0]?.end ?? number;
/** Рост в рассказе и в профиле начинается с одного числа: «подняли до» спора не объясняет. */
const sameGrowth = (text: string, now: Fact, profile: string, before: Fact): boolean =>
  growths(text).some(
    (told) =>
      same(told.fact, now) &&
      growths(profile).some((was) => was.start === told.start && same(was.fact, before)),
  );
const FROM = new RegExp(`(?<!\\p{L})(?:с|со|от|from)\\s+(${NUMBER.source})`, 'giu');

/** «Рентабельность с 14 %» без итога: начало спорного роста отдельно ничего не говорит. */
function cutGrowth(text: string, request: PackageRequest, disputes: readonly Dispute[]): boolean {
  const whole = new Set(growths(text).map(({ start }) => start));
  const starts = growths(storyOf(request))
    .filter(({ fact }) => disputes.some(({ said }) => holds(said, fact)))
    .map(({ start }) => start);
  return [...text.matchAll(FROM)]
    .map(([, start = '']) => digits(start))
    .some((start) => starts.includes(start) && !whole.has(start));
}

/**
 * «С 230 до 800 млн» при «с 230 до 920 млн» в профиле: один рост с разным итогом, а не новый рост.
 * Проценты от одного начала бывают и у разных показателей: их сверяем только со строкой, которую
 * правка заменяет.
 */
function sameStart(request: PackageRequest, output: PackageOutput): Dispute[] {
  const foreign = new Set(output.foreign);
  const told = request.sentences.filter(({ key, text }) => !foreign.has(key) && !CORRECTS.test(text));
  const profile = profileTexts(request);
  const lines = new Map(
    request.places.flatMap((place) => place.lines.map(({ key, text }) => [key, text] as const)),
  );
  const replaced = output.places.flatMap((place) =>
    place.lines.flatMap(({ replaces }) => (replaces ?? []).flatMap((key) => lines.get(key) ?? [])),
  );
  return told.flatMap(({ text }) =>
    growths(text).flatMap(({ start, end, fact }) => {
      if (profile.some((one) => growths(one).some((was) => same(was.fact, fact)))) return [];
      const known = (fact.percent ? replaced : profile)
        .flatMap(growths)
        .find((was) => was.start === start && was.fact.percent === fact.percent);
      return known ? [{ about: '', said: end, known: known.end, inProfile: true }] : [];
    }),
  );
}

/** Два числа, поставленные ростом или падением, хотя вместе их никто не называл. */
function inventedTrend(text: string, request: PackageRequest): Dispute | undefined {
  const story = storyOf(request);
  const sources = [story, ...profileTexts(request)];
  for (const sentence of sentencesOf(text)) {
    const numbers = [...sentence.matchAll(new RegExp(NUMBER.source, 'giu'))].filter(
      ([number]) => !YEAR.test(number.trim()),
    );
    for (const [index, next] of numbers.slice(1).entries()) {
      const known = numbers[index]!;
      const [before, now] = [main(known[0]), main(next[0])];
      if (!before || !now || before.percent !== now.percent) continue;
      const between = sentence.slice(known.index + known[0].length, next.index);
      if (!TREND.test(between) && !sameLabel(sentence.slice(0, known.index), between)) continue;
      if (!holds(story, now) || holds(story, before)) continue;
      const told = request.sentences.filter((one) => holds(one.text, now));
      if (told.some((one) => settles(one.text, now))) continue;
      const unit = unitAt(sentence, next);
      if (!unit || unitAt(sentence, known) !== unit) continue;
      if (sources.some((source) => holds(source, before) && holds(source, now))) continue;
      return { about: '', said: next[0].trim(), known: known[0].trim(), inProfile: true };
    }
  }
  return undefined;
}

/** Единица числа: «млн», «$M», «%», «человек». Без общей единицы два числа ростом не считаются. */
const COUNTED = /^\s*(человек|сотрудник|дн|час|минут|руб|people|days|hours|minutes)/iu;
const unitAt = (sentence: string, match: RegExpExecArray): string => {
  const own = match[0].replace(/[\d\s.,+]/gu, '').slice(0, 3);
  const counted = COUNTED.exec(sentence.slice(match.index + match[0].length))?.[1] ?? '';
  return `${own}${counted}`.toLowerCase();
};

/** «640» в ответе — это «640 миллионов рублей» из вопроса: единицу кандидат не повторяет. */
function names(text: string, number: string): boolean {
  const fact = main(number);
  const bare = main(number.replace(/\p{L}+/gu, ' '));
  return [fact, bare].some((one) => one !== undefined && holds(text, one));
}

/** Что кандидат сказал о спорном числе после вопроса о нём. */
function answerTo(
  { clarified, question, replies = [], sentences }: PackageRequest,
  { said, known }: Dispute,
): 'said' | 'known' | 'silent' | undefined {
  const [now, before] = [main(said), main(known)];
  if (!clarified || !now || !before) return undefined;
  if (!holds(question, now) || !holds(question, before)) return undefined;
  const later = sentences.filter(
    ({ key, text }) => replies.includes(key) && !text.trim().endsWith('?'),
  );
  // Последнее слово за кандидатом: «480» и потом «нет, 640» — это 640.
  const named = later.filter(({ text }) => names(text, said) || names(text, known)).at(-1);
  if (named) {
    if (!names(named.text, said)) return 'known';
    if (!names(named.text, known) || settles(named.text, now)) return 'said';
  }
  return later.some(({ text }) => CHOOSES.test(text)) ? 'said' : 'silent';
}

/** Модель назвала «640» без единицы: берём число так, как оно стоит в тексте. */
function inFull(number: string, text: string): string {
  const fact = main(number);
  if (!fact || holds(text, fact)) return number;
  const written = [...text.matchAll(new RegExp(NUMBER.source, 'giu'))].map(([one]) => one.trim());
  return written.find((one) => main(one.replace(/\p{L}+/gu, ' '))?.value === fact.value) ?? number;
}

/** Спор, который назвала модель: оба числа должны и правда стоять в рассказе и в профиле. */
function fromModel(request: PackageRequest, output: PackageOutput): Dispute[] {
  const foreign = new Set(output.foreign);
  const own = request.sentences.filter(({ key }) => !foreign.has(key));
  const profile = profileTexts(request).join('\n');
  const story = own.map(({ text }) => text).join('\n');
  return output.disputes.flatMap(({ about, ...numbers }) => {
    const said = inFull(outcome(numbers.said), story);
    const known = inFull(outcome(numbers.known), `${profile}\n${story}`);
    const [now, before] = [main(said), main(known)];
    if (!now || !before || same(now, before)) return [];
    const told = own.filter(({ text }) => holds(text, now));
    const inProfile = holds(profile, before);
    // Два числа в самом рассказе: «упал на 12» и «упал на 20» — не рост, а спор.
    const settled = ({ text }: { readonly text: string }) =>
      inProfile && !sameGrowth(text, now, profile, before)
        ? settles(text, now)
        : CORRECTS.test(text);
    if (told.length === 0 || told.some(settled)) return [];
    if (!inProfile && !own.some(({ text }) => holds(text, before))) return [];
    // «С 90 до 60 дней» в одной фразе — рассказ о росте, а не спор.
    if (told.some(({ text }) => holds(text, before))) return [];
    const label = unsourcedQuantities(about, [said, known]).length === 0 ? about.trim() : '';
    return [{ about: label.slice(0, LABEL_MAX), said, known, inProfile }];
  });
}

/** Числа, о которых консультант уже спросил: их помнит вопрос, что бы ни ответила модель. */
const ASKED_PAIR =
  /(?:в профиле|вы назвали и|your profile says|you named both) (.+?)(?:, в рассказе|, и|, you told me| and) (.+?)(?=;|\. (?:Как|Which))/giu;
const askedBefore = ({ clarified, question }: PackageRequest): Dispute[] =>
  clarified
    ? [...question.matchAll(ASKED_PAIR)].map(([whole, known, said]) => ({
        ...{ about: '', said: said!, known: known! },
        inProfile: /^(?:в профиле|your profile)/iu.test(whole),
      }))
    : [];

/** Споры, где кандидат выбрал новое число: прежнее в профиле больше не верно. */
export const settledDisputes = (request: PackageRequest): Dispute[] =>
  askedBefore(request).filter(
    (dispute) => dispute.inProfile && answerTo(request, dispute) === 'said',
  );

/** Новое число уже в правке, а прежнее ещё стоит рядом или в другом разделе. */
export function staleNumbers(
  settled: readonly Dispute[],
  written: readonly string[],
  standing: readonly string[],
): string[] {
  return settled.flatMap(({ said, known }) => {
    const [now, before] = [main(said), main(known)];
    if (!now || !before || !written.some((text) => holds(text, now))) return [];
    const left = [...written, ...standing].filter((text) => holds(text, before));
    return left.map(
      (text) => `«${text.slice(0, 80)}»: кандидат подтвердил ${said}, замени здесь ${known}`,
    );
  });
}

const TEAM =
  /(?:(?<!\p{L})(?:команд|подчинени|team)\p{L}*)[^.\d]{0,20}(\d+\s*(?:человек|сотрудник|людей|people|employees|engineers|разработчик)\p{L}*)/iu;

/** «В команде 40 человек» при 25 в профиле: размер команды — тоже число, о котором надо спросить. */
function teamDisputes(request: PackageRequest, output: PackageOutput): Dispute[] {
  return output.places.flatMap(({ place: key, team }) => {
    const place = request.places.find((one) => one.key === key);
    const now = team ? main(String(team.size)) : undefined;
    if (!place || !now) return [];
    const written = place.lines.map(({ text }) => TEAM.exec(text)?.[1]).find(Boolean);
    const known = place.teamSize ? String(place.teamSize) : written;
    const told = request.sentences.filter(({ text }) => holds(text, now));
    if (!known || holds(known, now) || told.length === 0) return [];
    if (told.some(({ text }) => settles(text, now) || holds(text, main(known)!))) return [];
    const about = place.language === 'en' && !/[а-яё]/iu.test(told[0]!.text) ? 'team' : 'команда';
    return [{ about, said: String(now.value), known, inProfile: true }];
  });
}

export function disputesOf(request: PackageRequest, output: PackageOutput): Dispute[] {
  const texts = [
    output.about?.text ?? '',
    ...output.places.flatMap(({ lines }) => lines.map(({ text }) => text)),
    ...output.projects.map(({ description }) => description),
  ];
  const trends = texts.flatMap((text) => inventedTrend(text, request) ?? []);
  const seen: Dispute[] = [];
  for (const dispute of [
    ...askedBefore(request),
    ...fromModel(request, output),
    ...sameStart(request, output),
    ...teamDisputes(request, output),
    ...trends,
  ]) {
    const [said, known] = [main(dispute.said), main(dispute.known)];
    const twin = seen.some(
      (one) => said && known && holds(one.said, said) && holds(one.known, known),
    );
    if (twin) continue;
    const answer = answerTo(request, dispute);
    if (answer !== 'said') seen.push(answer ? { ...dispute, asked: true } : dispute);
  }
  return seen;
}

/** Спорные числа текста: новое — всегда, прежнее — если его нет и в самом профиле. */
export const disputedIn = (text: string, disputes: readonly Dispute[]): string[] =>
  disputes.flatMap(({ said, known, inProfile }) =>
    [said, ...(inProfile ? [] : [known])].filter((number) => {
      const fact = main(number);
      return fact !== undefined && holds(text, fact);
    }),
  );

/** Почему строку с такими числами вносить нельзя. */
export function disputeProblem(
  text: string,
  replaced: string,
  disputes: readonly Dispute[],
  request: PackageRequest,
): string | undefined {
  const disputed = disputedIn(text, disputes);
  const both = settledDisputes(request).find(({ said, known }) =>
    [main(said), main(known)].every((fact) => fact !== undefined && holds(text, fact)),
  );
  if (both) return `кандидат подтвердил ${both.said}, число ${both.known} убери`;
  if (disputed.length > 0)
    return `число ${disputed.join(', ')} спорит с другим, кандидат его ещё не подтвердил; напиши строку без него`;
  if (cutGrowth(text, request, disputes))
    return 'начало роста без итога ничего не говорит; напиши строку без этого показателя';
  const dropped = disputes.find(({ known }) => {
    const fact = main(known);
    return fact && holds(replaced, fact) && !holds(text, fact);
  });
  if (dropped)
    return `прежнее число ${dropped.known} оставь: кандидат ещё не сказал, что оно неверно`;
  return inventedTrend(text, request)
    ? 'рост или снижение из этих чисел кандидат не называл; напиши без него'
    : undefined;
}

export const isDisputedValue = (value: number, disputes: readonly Dispute[]): boolean =>
  disputes.some(({ said, known }) =>
    [main(said), main(known)].some((fact) => fact?.value === value),
  );

/** Один вопрос обо всех спорных числах: сколько их помещается целиком. */
export function disputeQuestion(
  disputes: readonly Dispute[],
  language: 'ru' | 'en',
  limit: number,
): string | undefined {
  const asked = disputes.filter((dispute) => !dispute.asked).slice(0, ASKED_MAX);
  while (asked.length > 0) {
    const question = questionAbout(asked, language);
    if (question.length <= limit) return question;
    asked.pop();
  }
  return undefined;
}

function questionAbout(asked: readonly Dispute[], language: 'ru' | 'en'): string {
  const pairs = asked.map(({ about, said, known, inProfile }) => {
    const label = about ? `${about}: ` : '';
    if (language === 'en')
      return inProfile
        ? `${label}your profile says ${known}, you told me ${said}`
        : `${label}you named both ${known} and ${said}`;
    return inProfile
      ? `${label}в профиле ${known}, в рассказе ${said}`
      : `${label}вы назвали и ${known}, и ${said}`;
  });
  const text = pairs.join('; ');
  const first = text.charAt(0).toLocaleUpperCase(language) + text.slice(1);
  const many = asked.length > 1;
  if (language === 'en') return `${first}. Which ${many ? 'numbers are' : 'number is'} right?`;
  return `${first}. ${many ? 'Какие цифры верны' : 'Какая цифра верна'}?`;
}

/** Вопрос о сроке, который длиннее самого места. */
export const spanQuestion = (
  { said, group }: { readonly said: string; readonly group: string },
  language: 'ru' | 'en',
): string =>
  language === 'en'
    ? `“${said}” is longer than the dates of “${group}”. Which is right?`
    : `«${said}» больше, чем длится «${group}» по датам. Как правильно?`;
