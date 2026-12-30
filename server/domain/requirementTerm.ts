/**
 * Требование вакансии в тексте резюме — только целым термином: «Go» не находится в «go-to-market»,
 * «C» — в «C++» и «C#», «R» — в «R&D», «NET» — в «.NET». Внутри термина пробел и дефис равны.
 * Дефис между латиницей и кириллицей термин не продолжает: «Go-разработчик» — это Go.
 */
const SEPARATOR = /[^\p{L}\p{N}+#.&]+/u;
const BEFORE = String.raw`(?<![\p{L}\p{N}+#&]|[\p{L}\p{N}][-.]|(?:^|[^\p{L}\p{N}])\.)`;
const AFTER = String.raw`(?![\p{L}\p{N}+#&]|\.[\p{L}\p{N}])`;
const AFTER_LATIN = String.raw`(?!-[\p{Script=Latin}\p{N}])`;
const AFTER_CYRILLIC = String.raw`(?!-[\p{Script=Cyrillic}\p{N}])`;
const SHORT_LATIN = /^[a-z]{1,2}$/iu;
/** «Go to market» без дефисов — тоже не язык. */
const NOT_GO_TO = String.raw`(?!\s+to\b)`;

const escaped = (value: string) => value.replace(/[.+]/gu, String.raw`\$&`);

function tokensOf(requirement: string): string[] {
  return requirement
    .trim()
    .split(SEPARATOR)
    .map((token) => token.replace(/[.&]+$/u, ''))
    .filter((token) => /[\p{L}\p{N}]/u.test(token));
}

/** Одни и те же требования сверяются с каждой строкой резюме: выражение собирается один раз. */
const MAX_PATTERNS = 500;
const patterns = new Map<string, Term | null>();

interface Term {
  readonly pattern: RegExp;
  /** Слова термина без регистра: нет хотя бы одного — термина в тексте нет. */
  readonly words: readonly string[];
}

/** Одинаково для букв, которые выражение с флагом `i` считает равными: «K» и знак кельвина, «σ» и «ς». */
const folded = (text: string): string => text.toLowerCase().toUpperCase().toLowerCase().replace(/ς/gu, 'σ');

function patternOf(requirement: string): Term | null {
  const known = patterns.get(requirement);
  if (known !== undefined) return known;
  if (patterns.size >= MAX_PATTERNS) patterns.clear();
  const pattern = buildPattern(requirement);
  patterns.set(requirement, pattern);
  return pattern;
}

function buildPattern(requirement: string): Term | null {
  const tokens = tokensOf(requirement);
  const term = tokens.join(' ');
  if (!term) return null;
  const tail = /\p{Script=Cyrillic}$/u.test(term) ? AFTER_CYRILLIC : AFTER_LATIN;
  const goTo = /^go$/iu.test(term) ? NOT_GO_TO : '';
  const body = tokens.map(escaped).join(String.raw`[^\p{L}\p{N}]+`);
  return { pattern: new RegExp(`${BEFORE}${body}${AFTER}${tail}${goTo}`, 'giu'), words: tokens.map(folded) };
}

export function termAppears(requirement: string, text: string): boolean {
  const term = patternOf(requirement);
  if (!term) return false;
  // Сборка резюме сверяет тысячи пар, и почти все мимо: поиск слова дешевле выражения (B989).
  const plain = folded(text);
  if (!term.words.every((word) => plain.includes(word))) return false;
  // Короткое латинское слово строчными («go», «r») — не название языка.
  const short = SHORT_LATIN.test(requirement.trim());
  return [...text.matchAll(term.pattern)].some(
    ([found]) => !short || found !== found.toLocaleLowerCase('en-US'),
  );
}
