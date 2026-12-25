/**
 * B919: the upload reads CVs written in German, Spanish, French and Portuguese.
 * The shared parser knows English and Russian headings and month names, so the
 * text of the file is brought to those words, and the sections it cannot read in
 * these layouts are read here. The words the person wrote are left as they are.
 */
import type { BuilderEducation, BuilderJob } from '../../../../shared/resumeBuilder/model';
import {
  readContacts,
  readEducation,
  readJobs,
  readsSurely,
  readsWithCompanies,
} from './foreignSections';
import { monthYear } from '../../../../shared/resumeBuilder/monthYear';
import { markOwnLayout } from './ownFileLayout';

const HEADINGS: ReadonlyArray<readonly [string, readonly string[]]> = [
  [
    'Work Experience',
    [
      'work experience',
      'experience',
      'professional experience',
      'experiência de trabalho',
      'berufserfahrung',
      'berufliche erfahrung',
      'beruflicher werdegang',
      'werdegang',
      'praxiserfahrung',
      'experiencia',
      'experiencia laboral',
      'experiencia profesional',
      'trayectoria profesional',
      'expérience',
      'expériences',
      'expérience professionnelle',
      'expériences professionnelles',
      'parcours professionnel',
      'experiência',
      'experiência profissional',
      'experiências profissionais',
      'histórico profissional',
    ],
  ],
  [
    'Education',
    [
      'education',
      'ausbildung',
      'studium',
      'bildungsweg',
      'akademische ausbildung',
      'schulbildung',
      'formación',
      'formación académica',
      'educación',
      'estudios',
      'formation',
      'formations',
      'études',
      'diplômes',
      'formação',
      'formação acadêmica',
      'formação académica',
      'educação',
      'escolaridade',
    ],
  ],
  [
    'Skills',
    [
      'skills',
      'competencias técnicas',
      'competências técnicas',
      'compétences techniques',
      'kenntnisse',
      'fähigkeiten',
      'kompetenzen',
      'it-kenntnisse',
      'edv-kenntnisse',
      'competencias',
      'habilidades',
      'aptitudes',
      'conocimientos',
      'compétences',
      'competências',
      'conhecimentos',
    ],
  ],
  [
    'Summary',
    ['summary', 'profil', 'kurzprofil', 'perfil', 'perfil profissional', 'perfil profesional',
     'sobre mim', 'sobre mí', 'über mich', 'resumen', 'résumé', 'à propos', 'resumo'],
  ],
  ['Languages', ['languages', 'sprachen', 'sprachkenntnisse', 'idiomas', 'langues']],
  [
    'Other',
    [
      'certificates',
      'certifications',
      'courses',
      'projects',
      'references',
      'interests',
      'zertifikate',
      'weiterbildung',
      'projekte',
      'referenzen',
      'interessen',
      'hobbys',
      'certificaciones',
      'certificados',
      'cursos',
      'proyectos',
      'referencias',
      'intereses',
      'certificações',
      'projetos',
      'referências',
      'interesses',
      'projets',
      'références',
      'centres d’intérêt',
      "centres d'intérêt",
    ],
  ],
  [
    'Key results',
    [
      'key results',
      'wichtigste erfolge',
      'logros principales',
      'principales réalisations',
      'principais resultados',
    ],
  ],
];

const MONTH_NAMES: ReadonlyArray<readonly [string, string]> = [
  ['January', 'januar|jänner|jan|enero|ene|janvier|janv|janeiro'],
  ['February', 'februar|feb|febrero|février|févr|fevereiro|fev'],
  ['March', 'märz|mär|mrz|marzo|mar|mars|março'],
  ['April', 'april|abril|abr|avril|avr'],
  ['May', 'mai|mayo|maio'],
  ['June', 'juni|jun|junio|juin|junho'],
  ['July', 'juli|jul|julio|juillet|juil|julho'],
  ['August', 'august|agosto|ago|août'],
  ['September', 'september|sept|sep|septiembre|setiembre|septembre|setembro|set'],
  ['October', 'oktober|okt|octubre|octobre|outubro|out'],
  ['November', 'november|nov|noviembre|novembre|novembro'],
  ['December', 'dezember|dez|diciembre|dic|décembre|déc|dezembro'],
];

const ENGLISH_MONTHS = MONTH_NAMES.map(([english]) => english);

const NAMED_MONTH = new RegExp(
  `(?<![\\p{L}])(${MONTH_NAMES.map(([, names]) => names).join('|')})\\.?\\s+(?:(?:de|del)\\s+)?(?=(?:19|20)\\d{2})`,
  'giu',
);
const NUMBERED_MONTH = /(?<![\d./])(0?[1-9]|1[0-2])[./]((?:19|20)\d{2})(?!\d)/gu;
const ONGOING =
  /(?<=(?:19|20)\d{2}\s*(?:—|–|-|bis|à|a|até|hasta)\s*)(?:(?:à|a)\s+)?(?:hasta la actualidad|actualmente|hoy|hoje|en cours|heute|jetzt|aktuell|actualidad|la actualidad|actual|presente|présent|aujourd['’]hui|ce jour|atualmente|atual|o momento)(?=\s*(?:$|[·|,()]))/giu;
const RANGE_WORD = new RegExp(
  `((?:19|20)\\d{2})\\s+(?:bis|à|a|até|hasta)\\s+(?=(?:${ENGLISH_MONTHS.join('|')})\\s|(?:19|20)\\d{2}|present)`,
  'gu',
);
const SINCE = /^(?:seit|desde|depuis)\s+((?:\p{L}+\s+)?(?:19|20)\d{2})$/iu;

/**
 * Month names are renamed only on a line that states a period: «out», «set» or
 * «mar» in ordinary prose are words, not October, September or March.
 */
const PERIOD_LINE = new RegExp(
  [
    // «2017 – actualidad», «09/2017 bis 02/2021», «sept. 2017 a febrero de 2021»
    '(?:19|20)\\d{2}\\s*(?:—|–|-|bis|à|a|até|hasta)\\s*(?:(?:(?:\\p{L}+\\.?\\s+)?(?:(?:de|del)\\s+)?(?:\\d{1,2}[./])?(?:19|20)\\d{2})|(?:(?:à|a|la)\\s+)?(?:present|heute|jetzt|aktuell|actual|presente|présent|aujourd|ce jour|en cours|hasta la actualidad|la actualidad|hoy|hoje|atual|o momento))',
    // a line that is only a date, with or without «since»
    '^\\s*(?:(?:seit|desde|depuis)\\s+)?(?:\\p{L}+\\.?\\s+(?:(?:de|del)\\s+)?|\\d{1,2}[./])(?:19|20)\\d{2}\\s*$',
  ].join('|'),
  'iu',
);

function englishMonth(name: string): string {
  const key = name.toLowerCase();
  const found = MONTH_NAMES.find(([, names]) => names.split('|').includes(key));
  return found?.[0] ?? name;
}

const ENGLISH_HEADINGS = new Set([
  ...HEADINGS.map(([english]) => english.toLowerCase()),
  'experience',
  'professional experience',
  'certificates',
  'certifications',
  'courses',
  'projects',
  'references',
  'interests',
]);
const RUSSIAN_HEADING =
  /^[#\s]*(?:опыт работы|образование|навыки|ключевые навыки|о себе)(?![\p{L}])/imu;
const EXPERIENCE_HEADING = /^(?:Work Experience$|[#\s]*опыт работы(?![\p{L}]))/imu;

const headingKey = (line: string): string =>
  line
    .replace(/^[#\s]+/u, '')
    .replace(/[\s:]+$/u, '')
    .toLowerCase();

function heading(line: string): string {
  const key = headingKey(line);
  const found = HEADINGS.find(([, names]) => names.includes(key));
  return found?.[0] ?? line;
}

/** The name of a section, in English or in one of the four languages: never a job title. */
export function isSectionHeading(line: string): boolean {
  const key = headingKey(line);
  return HEADINGS.some(([, names]) => names.includes(key));
}

/** A heading in German, Spanish, French or Portuguese. */
function isForeignHeading(line: string): boolean {
  const key = headingKey(line);
  return !ENGLISH_HEADINGS.has(key) && heading(line) !== line;
}

/**
 * The language is told by the section headings: one Russian word in a German CV
 * («Sprachen: Deutsch, Русский») does not make it a Russian CV.
 */
export function isRussianResume(text: string): boolean {
  if (RUSSIAN_HEADING.test(text)) return true;
  return /\p{Script=Cyrillic}/u.test(text) && !text.split('\n').some(isForeignHeading);
}

function period(line: string): string {
  if (!PERIOD_LINE.test(line)) return line;
  const months = line
    .replace(NAMED_MONTH, (_match, name: string) => `${englishMonth(name)} `)
    .replace(
      NUMBERED_MONTH,
      (_match, month: string, year: string) => `${ENGLISH_MONTHS[Number(month) - 1]} ${year}`,
    );
  const since = SINCE.exec(months.trim());
  const open = since ? `${since[1]} — present` : months;
  return open.replace(ONGOING, 'present').replace(RANGE_WORD, '$1 — ');
}

export interface ForeignResume {
  /** What the shared parser reads: without the sections read here. */
  readonly text: string;
  readonly hasExperience: boolean;
  /** The experience section as the file words it, for places that were not told apart. */
  readonly experienceLines?: readonly string[];
  /** The places read may be merged or have their names swapped. */
  readonly unsure?: boolean;
  readonly jobs?: BuilderJob[];
  readonly education?: BuilderEducation[];
  readonly results?: string[];
  readonly skills?: string;
  readonly about?: string;
  readonly languages?: string;
  readonly city?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly link?: string;
}

interface Section {
  readonly name: string;
  readonly lines: readonly string[];
}

const SECTION_NAMES = new Set(HEADINGS.map(([english]) => english));

/** The head of the file and then one section per heading. */
function sectionsOf(lines: readonly string[]): Section[] {
  const starts = lines.flatMap((line, index) => (SECTION_NAMES.has(line) ? [index] : []));
  return [-1, ...starts].map((start, index) => ({
    name: start < 0 ? '' : lines[start],
    lines: lines.slice(start + 1, starts[index] ?? lines.length),
  }));
}

const filled = (lines: readonly string[] = []) =>
  lines.map((line) => line.replace(/^\s*[-•*]\s+/u, '').trim()).filter(Boolean);

const joined = (lines: readonly string[] | undefined, by: string, max: number) =>
  filled(lines).join(by).slice(0, max) || undefined;

/** A file in one of these layouts has sections the shared parser would garble. */
function readSections(lines: readonly string[], toMonthYear: typeof monthYear): ForeignResume {
  const sections = sectionsOf(lines);
  const of = (name: string) => sections.find((section) => section.name === name)?.lines;
  const jobs = readJobs(of('Work Experience') ?? [], toMonthYear) ?? undefined;
  const education = readEducation(of('Education') ?? []) ?? undefined;
  const taken = new Set([jobs && 'Work Experience', education && 'Education']);
  const rest = sections
    .filter((section) => !taken.has(section.name))
    .flatMap((section) => (section.name ? [section.name, ...section.lines] : section.lines));
  const results = filled(of('Key results')).slice(0, 8);
  return {
    text: rest.join('\n'),
    hasExperience: of('Work Experience') !== undefined,
    unsure: Boolean(jobs && !readsSurely(of('Work Experience') ?? [], jobs)),
    ...readContacts(sections[0].lines),
    jobs,
    education,
    results: results.length ? results : undefined,
    skills: joined(of('Skills'), ', ', 1_000),
    about: joined(of('Summary'), '\n', 4_000),
    languages: joined(of('Languages'), ', ', 500),
  };
}

/** The lines under the experience heading, up to the next one. */
function experienceLines(lines: readonly string[], source: readonly string[]) {
  const start = lines.indexOf('Work Experience');
  if (start < 0) return undefined;
  const next = lines.findIndex((line, index) => index > start && SECTION_NAMES.has(line));
  return filled(source.slice(start + 1, next < 0 ? source.length : next));
}

/**
 * A CV in English from elsewhere stays with the shared parser, unless every place is read
 * here and its company is certain: the parser swapped «title over company».
 */
function isReadHere(lines: readonly string[], toMonthYear: typeof monthYear): boolean {
  const section = sectionsOf(lines).find((item) => item.name === 'Work Experience');
  const jobs = readJobs(section?.lines ?? [], toMonthYear);
  return Boolean(section && jobs && readsWithCompanies(section.lines, jobs));
}

export function readForeignResume(text: string): ForeignResume {
  // A Russian CV is read as it is: the parser already knows its words.
  if (isRussianResume(text)) return { text, hasExperience: EXPERIENCE_HEADING.test(text) };
  const marked = markOwnLayout(text);
  const source = marked.split('\n');
  const lines = source.map((line) => period(heading(line)));
  // An English CV from elsewhere stays with the shared parser; ours and the others are read here.
  const ownLayout = marked !== text || source.some((line) => /\S · .*(?:19|20)\d{2} — /u.test(line));
  // «03/2021» stays written with a slash.
  const slash = /(?<!\d)(?:0[1-9]|1[0-2])\/(?:19|20)\d{2}/u.test(text);
  const toMonthYear: typeof monthYear = (value) =>
    slash ? monthYear(value).replace('.', '/') : monthYear(value);
  const found = experienceLines(lines, source);
  const read =
    ownLayout || source.some(isForeignHeading) || isReadHere(lines, toMonthYear)
      ? readSections(lines, toMonthYear)
      : { text: lines.join('\n'), hasExperience: found !== undefined };
  return { ...read, experienceLines: found };
}
