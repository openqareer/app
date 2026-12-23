/**
 * B918: на каком языке написана вакансия. Языка в базе нет, поэтому он читается по названию и
 * выдержке: служебные слова, буквы и пометки вроде «(m/w/d)». Слова, общие для двух языков
 * (de, para, que, en), в счёт не идут. Мало примет — «unknown»; язык вне пяти — «other».
 */
export type VacancyTextLanguage = 'en' | 'de' | 'es' | 'pt' | 'fr' | 'ru' | 'other' | 'unknown';

type Scored = 'en' | 'de' | 'es' | 'pt' | 'fr' | 'nl' | 'it' | 'pl' | 'nordic' | 'tr';

const words = (list: string): ReadonlySet<string> => new Set(list.split(' '));

const WORDS: Readonly<Record<Scored, ReadonlySet<string>>> = {
  en: words(
    'the and of with for you your our are will this that from their looking join who have has about across within be we is role',
  ),
  de: words(
    'und der das den dem ein eine einen einem einer für mit ist sind wir du sie dein deine deinen unser unsere unseren bei zur zum auf sowie oder nicht als auch werden suchen aufgaben ihre ihr uns über dich entwickler mitarbeiter leiter sachbearbeiter berater werkstudent ausbildung leitung vertrieb',
  ),
  es: words(
    'el los las del con una y más nuestro nuestra eres trabajo experiencia equipo puesto desarrollo gestión años conocimientos al su sus donde como desarrollador ingeniero asesor jefe ofrecemos contable cuentas consultoría ventas',
  ),
  pt: words(
    'os do dos da das com uma um em não você vaga experiência trabalho equipe desenvolvimento gestão conhecimento são também atividades pessoas nossa nosso sua seu na ao pela pelo desenvolvedor engenheiro estagiário atuar planejamento financiamento treinador orçamentista vendas enfermagem',
  ),
  fr: words(
    'le les des du et nous vous votre vos notre une pour avec sur chez est sont au aux qui dans ce cette poste recherchons rejoignez entreprise équipe expérience développeur ingénieur chargé chargée alternance',
  ),
  nl: words('het een van voor jij wij onze zijn wordt bij naar met jouw ons je ben zoek'),
  it: words(
    'il gli della delle di che sono nostro nostra lavoro siamo azienda nella alla risorse ricerchiamo',
  ),
  pl: words('się oraz jest dla praca stanowisko doświadczenie pracy firma umowy'),
  nordic: words('och att för som är og til ikke vil hos deg dig vår våra eller'),
  tr: words('ve bir için ile olarak olan deneyim'),
};

const CYRILLIC = /[\u0400-\u04FF]/u;
/** Письменности, у которых своих слов в списках нет. */
const OTHER_SCRIPT = new RegExp(
  [
    'Greek',
    'Hebrew',
    'Arabic',
    'Devanagari',
    'Bengali',
    'Gurmukhi',
    'Gujarati',
    'Oriya',
    'Tamil',
    'Telugu',
    'Kannada',
    'Malayalam',
    'Sinhala',
    'Thai',
    'Hiragana',
    'Katakana',
    'Han',
    'Hangul',
  ]
    .map((script) => `\\p{Script=${script}}`)
    .join('|'),
  'u',
);

const MARKS: readonly (readonly [RegExp, Scored, number])[] = [
  [/ß/u, 'de', 2],
  [/\b(?:m\s*\/\s*w|w\s*\/\s*m)(?:\s*\/\s*[dx*])?\b/iu, 'de', 3],
  [/\b(?:h\s*\/\s*f|f\s*\/\s*h)\b/iu, 'fr', 3],
  [/[äöü]/u, 'de', 1],
  [/[ñ¿¡]/u, 'es', 2],
  [/[ãõ]/u, 'pt', 2],
  [/[èêàœ]/u, 'fr', 1],
  [/[ąęłśźż]/u, 'pl', 3],
  [/[ğşı]/u, 'tr', 3],
  [/[åø]/u, 'nordic', 2],
];

const MIN_SCORE = 2;

const WORD_LANGUAGES: ReadonlyMap<string, readonly Scored[]> = (
  Object.keys(WORDS) as Scored[]
).reduce((index, language) => {
  for (const word of WORDS[language]) index.set(word, [...(index.get(word) ?? []), language]);
  return index;
}, new Map<string, Scored[]>());

function scoresOf(text: string): Map<Scored, number> {
  const scores = new Map<Scored, number>();
  const add = (language: Scored, points: number) =>
    scores.set(language, (scores.get(language) ?? 0) + points);
  for (const token of text.toLowerCase().match(/\p{L}+/gu) ?? []) {
    for (const language of WORD_LANGUAGES.get(token) ?? []) add(language, 1);
  }
  for (const [mark, language, points] of MARKS) {
    if (points > 0 && mark.test(text)) add(language, points);
  }
  return scores;
}

const SHOWN: ReadonlySet<string> = new Set(['en', 'de', 'es', 'pt', 'fr']);

export function vacancyTextLanguage(title: string, summary: string): VacancyTextLanguage {
  const text = `${title}\n${summary}`;
  if (CYRILLIC.test(text)) return 'ru';
  if (OTHER_SCRIPT.test(text)) return 'other';
  const [first, second] = [...scoresOf(text)].sort((a, b) => b[1] - a[1]);
  if (!first || first[1] < MIN_SCORE) return 'unknown';
  if (second && second[1] === first[1]) return 'unknown';
  return SHOWN.has(first[0]) ? (first[0] as VacancyTextLanguage) : 'other';
}
