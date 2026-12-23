/**
 * B919: the upload reads CVs written in German, Spanish, French and Portuguese.
 * The shared parser knows English and Russian headings and month names, so the
 * text of the file is brought to those words before it is parsed. The words the
 * person wrote about their work are left as they are.
 */

const HEADINGS: ReadonlyArray<readonly [string, readonly string[]]> = [
  [
    'Work Experience',
    [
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
  ['Summary', ['profil', 'kurzprofil', 'perfil', 'resumen', 'résumé', 'à propos', 'resumo']],
  ['Languages', ['sprachen', 'sprachkenntnisse', 'idiomas', 'langues']],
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
  /(?<=(?:19|20)\d{2}\s*(?:—|–|-|bis|à|a|até)\s*)(?:(?:à|a)\s+)?(?:heute|jetzt|aktuell|actualidad|la actualidad|actual|presente|présent|aujourd['’]hui|ce jour|atualmente|atual|o momento)(?=\s*(?:$|[·|,(]))/giu;
const RANGE_WORD = new RegExp(
  `((?:19|20)\\d{2})\\s+(?:bis|à|a|até)\\s+(?=(?:${ENGLISH_MONTHS.join('|')})\\s|(?:19|20)\\d{2}|present)`,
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
    '(?:19|20)\\d{2}\\s*(?:—|–|-|bis|à|a|até)\\s*(?:(?:(?:\\p{L}+\\.?\\s+)?(?:(?:de|del)\\s+)?(?:\\d{1,2}[./])?(?:19|20)\\d{2})|(?:(?:à|a|la)\\s+)?(?:present|heute|jetzt|aktuell|actual|presente|présent|aujourd|ce jour|atual|o momento))',
    // a line that is only a date, with or without «since»
    '^\\s*(?:(?:seit|desde|depuis)\\s+)?(?:\\p{L}+\\.?\\s+(?:(?:de|del)\\s+)?|\\d{1,2}[./])(?:19|20)\\d{2}\\s*$',
  ].join('|'),
  'iu',
);

/** The builder's own place of work: «Role, Company» then «City · period». */
const OWN_PLACE = /^(.+?), (.+)\n(.+?) · ((?:\p{L}+ )?(?:19|20)\d{2} — .+)$/gmu;

function englishMonth(name: string): string {
  const key = name.toLowerCase();
  const found = MONTH_NAMES.find(([, names]) => names.split('|').includes(key));
  return found?.[0] ?? name;
}

function heading(line: string): string {
  const key = line.trim().replace(/\s*:$/u, '').toLowerCase();
  const found = HEADINGS.find(([, names]) => names.includes(key));
  return found?.[0] ?? line;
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

export function readableResumeText(text: string): string {
  // A Russian CV is read as it is: the parser already knows its words.
  if (/\p{Script=Cyrillic}/u.test(text)) return text;
  return text
    .split('\n')
    .map((line) => period(heading(line)))
    .join('\n')
    .replace(OWN_PLACE, '$2, $3 — $1\n$4');
}
