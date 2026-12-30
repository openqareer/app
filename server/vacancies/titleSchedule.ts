/**
 * B988: смена и занятость, прямо названные в должности. У вакансии первой и второй смены бывает один
 * текст, но откликаются на них отдельно. Только русский и английский: в выборке прода других нет.
 */

interface TitleSchedule {
  readonly shift: string;
  readonly employment: string;
}

type Sign = readonly [value: string, pattern: RegExp];

/**
 * «1st shift», «1st/2nd shift», «1-я смена», «1 и 2 смена». Окончание числа — только порядковое и повторов
 * не больше трёх: иначе «1 и 1 и 1…» разбиралось бы множеством способов, а название приходит извне.
 */
const NUMBERED_SHIFT =
  /(?<![\p{L}\p{N}])((?:(?:1st|2nd|3rd|first|second|third|[123](?:\s?-?\s?(?:ая|ую|ой|я|ю|й))?(?!\p{L})|(?:перв|втор|трет)[а-я]{1,4})(?:\s*(?:[/,&+]|and|or|и|или)\s*|[\s-]+)){1,3})(?:shift|смен)/giu;

/** Первая смена дневная, вторая вечерняя, третья ночная: «2nd Shift» и «Weekend Shift» — разные. */
const NUMBERS: readonly Sign[] = [
  ['day', /1|first|перв/iu],
  ['evening', /2|second|втор/iu],
  ['night', /3|third|трет/iu],
];

/** «Day camp», «per day», «7 days» и «дневной стационар» — не смена. */
const TIMES: readonly Sign[] = [
  [
    'day',
    /(?<!\d[\s-]?|\b(?:per|same|every|next|summer)[\s-])\bdays?\b(?![\s-]?(?:care|camp|program|treatment|school|spa|surgery|hab|center|centre|rate|one|\d))|(?<!\p{L})дневн(?!\p{L}*\s+стационар)|(?<!\p{L})день\s*[/и+-]+\s*ночь/iu,
  ],
  ['evening', /\bevenings?\b|(?<!\p{L})вечер/iu],
  ['night', /\b(?:over)?nights?\b|(?<!\p{L})ноч/iu],
  ['weekend', /\bweekends?\b|(?<!\p{L})выходн/iu],
];

/** `FT` и `PT` только прописными: «Ft Myers» — город, «30-FT» — футы. */
const EMPLOYMENT: readonly Sign[] = [
  [
    'full',
    /\bfull(?:[\s-]?time|\s?\/\s?part)\b|(?<!\p{L})полн(?:ая|ый|ой)\s+(?:занятост|рабоч|день|ставк)/iu,
  ],
  [
    'full',
    /(?<![\p{L}\d]|\d[\s-])FT(?![\p{L}\d]|\s+(?:MYERS|WORTH|LAUDERDALE|WAYNE|COLLINS|SMITH))/u,
  ],
  [
    'part',
    /\bpart[\s-]?time\b|(?<!\p{L})(?:частичн|неполн(?:ая|ый|ой)\s+(?:занятост|рабоч|день|ставк))/iu,
  ],
  ['part', /(?<![\p{L}\d])PT(?![\p{L}\d])/u],
];

const statedIn = (text: string, signs: readonly Sign[]): string[] =>
  signs.filter(([, pattern]) => pattern.test(text)).map(([value]) => value);

const asKey = (values: readonly string[]): string => [...new Set(values)].sort().join();

function titleSchedule(title: string): TitleSchedule {
  const numbered = Array.from(title.matchAll(NUMBERED_SHIFT), (match) => match[1]).join(' ');
  return {
    shift: asKey([...statedIn(numbered, NUMBERS), ...statedIn(title, TIMES)]),
    employment: asKey(statedIn(title, EMPLOYMENT)),
  };
}

const differ = (a: string, b: string): boolean => a !== '' && b !== '' && a !== b;

/** Обе должности называют смену или занятость, и они разные. Названа в одной — решает текст. */
export function hasOtherSchedule(a: string, b: string): boolean {
  if (a === b) return false;
  const [one, other] = [titleSchedule(a), titleSchedule(b)];
  return differ(one.shift, other.shift) || differ(one.employment, other.employment);
}
