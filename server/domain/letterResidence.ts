import { namesPlace } from './letterPlaces';
import {
  bareClause,
  CAPITALISED,
  continuesClaim,
  isBareBase,
  isBareLive,
  isBasedTag,
  isOwnClaim,
  isPlaceLabel,
  isHomePlace,
  isPlaceTag,
} from './letterResidenceClaims';
import { isRelocationTail, withForeignSubject, withOpenness, withoutInnerFormat } from './letterRelocationClaims';

/**
 * B946, решение владельца 24.12: письмо не говорит, где кандидат живёт, откуда и в каком формате работает,
 * есть ли у него право на работу. Такие слова убираются из текста, отклик из-за них не останавливается.
 * Опыт остаётся: визы сотрудников, удалённые команды, заводы и офисы в других городах.
 */

const PLACE_NAME = String.raw`(?:the\s+)?${CAPITALISED}(?:,\s+${CAPITALISED})?`;
const ORGANISATION =
  /\b(?:compan|firm|start-?up|group|team|business|client|customer|holding|plant|factory|office|provider|operator|bank|agency|manufacturer|retailer|vendor|distributor|supplier|employer|subsidiary|organi[sz]ation|enterprise|platform|project|warehouse|hospital|clinic|school|store|shop)\w*/iu;
/** «Team lead», «project manager» — должность, а не организация. */
const JOB_TITLE =
  /\b(?:team|project|product|group|office|platform|business|warehouse|store|shop|bank|client|customer)\s+(?=(?:lead|manager|director|head|developer|owner|engineer|analyst|executive|administrator|partner)\b)/giu;
/** «Engineers based in Dubai» — о других людях. */
const PEOPLE =
  /\b(?!(?:operations|sales|logistics|analytics|systems|business|process)\b)[a-z]{3,}s\b/u;

const aboutOthers = (words: string) => {
  const text = words.replace(JOB_TITLE, '');
  return ORGANISATION.test(text) || PEOPLE.test(text);
};

function withArticle(article: string, rest: string): string {
  if (!/^an?$/iu.test(article)) return `${article} ${rest}`;
  const vowel = /^[aeio]/iu.test(rest) || /^[FHLMNRSX][A-Z]/u.test(rest);
  return `${article[0]}${vowel ? 'n' : ''} ${rest}`;
}

const upperFirst = (text: string) =>
  text.replace(
    /^([^\p{L}\p{N}]*)(\p{Ll})/u,
    (_, lead: string, letter: string) => lead + letter.toUpperCase(),
  );

const PLACE_BASED =
  /^((?:.*?\b(?:I am|I['’]m|[Aa]s)\s+(?:(?:currently|now|also)\s+)?)??)(?:(an?|the)\s+)?(\p{Lu}[\p{L}]*(?:[ -]\p{Lu}[\p{L}]*)*)-based,?\s+(.*)$/su;
const LEADING_BASE = new RegExp(
  `^(?:(?:Currently|Now|Presently)\\s+)?(?:[Bb]ased|[Ll]ocated|[Ll]iving|[Rr]esiding)\\s+in\\s+${PLACE_NAME},\\s+(?=I\\b|I['’])`,
  'u',
);
const BASED_WITH = new RegExp(
  `^I(?:\\s+am|['’]m)\\s+(?:currently\\s+)?(?:based|located|living)\\s+in\\s+${PLACE_NAME},?\\s+with\\s+(?=\\d|over\\s|more\\s+than\\s)`,
  'u',
);
const SELF_BASED = new RegExp(
  `^(.*?\\b(?:I am|I['’]m|[Aa]s)\\s+an?\\s+)([^.,;]{1,80}?),?\\s+(?:currently\\s+)?(?:based|located|living|residing)\\s+in\\s+${PLACE_NAME}(.*)$`,
  'su',
);

/** Слова о месте внутри нужной фразы: «a Dubai-based COO with 15 years…» → «a COO with 15 years…». */
function withoutInnerPlace(sentence: string): string {
  const led = sentence.replace(LEADING_BASE, '').replace(BASED_WITH, 'I have ');
  const based = PLACE_BASED.exec(led);
  if (based) {
    const [, lead = '', article, place = '', rest = ''] = based;
    const [head = ''] = rest.split(/\s(?:with|who|and)\s|[,.;]/u);
    const owner = head.split(/\s+/u).slice(0, 4).join(' ');
    if (namesPlace(place) && !aboutOthers(owner) && !/^and\s/u.test(rest)) {
      return upperFirst(lead + (article ? withArticle(article, rest) : rest));
    }
  }
  const self = SELF_BASED.exec(led);
  if (!self || aboutOthers(self[2] ?? '')) return led;
  return `${self[1]}${self[2]}${self[3]}`;
}

/** Продолжение целиком о месте: «…, что даёт удобный часовой пояс». */
const EXPLAINS_CLAIM =
  /^(?:что|чтобы|потому|благодаря|which|because|giving|allowing|making)(?!\p{L})/iu;
/** Союз держался за убранную часть: «живу в Дубае, поэтому легко работаю с Азией». */
const LINK_WORD = /^(?:поэтому|но|а|где|откуда|так\s+что|so|but|therefore|where)\s+/iu;
const EN_VERB =
  /^(?:(?:also|now|currently)\s+)?(?:am|have|had|led|lead|built|build|run|ran|can|will|would|bring|manage|oversee|help|know|work|speak|sell|support|develop|design|drive|serve|travel|consult|advise|teach|hold|report|\p{L}{3,}ed)(?!\p{L})/u;
/** Остаток без глагола: «available immediately», «a certified PMP». */
const EN_COMPLEMENT =
  /^(?:(?:also|now|currently|fully|highly)\s+)?(?:an?|the|available|ready|open|able|happy|willing|keen|eager|fluent|bilingual|confident|passionate|proficient|responsible|free|experienced|skilled|certified|qualified|licensed|trained|focused|interested|motivated|dedicated|prepared|excited)(?!\p{L})/u;
const GERUNDS: Readonly<Record<string, string>> = {
  working: 'work',
  leading: 'lead',
  managing: 'manage',
  running: 'run',
  building: 'build',
  overseeing: 'oversee',
  helping: 'help',
  supporting: 'support',
  advising: 'advise',
  developing: 'develop',
};
const CLAUSE_BREAK = /(,\s+(?:и|and)\s+|[,;]\s+|\s+[—–]\s+|\s+(?:и|а также|and|und|et|y|e)\s+)/u;

interface Clause {
  readonly link: string;
  readonly text: string;
}

function clausesOf(sentence: string): Clause[] {
  const parts = sentence.split(CLAUSE_BREAK);
  return parts.flatMap((text, index) =>
    index % 2 === 1 ? [] : [{ link: index === 0 ? '' : (parts[index - 1] ?? ''), text }],
  );
}

function isClaim(clauses: readonly Clause[], index: number): boolean {
  const text = clauses[index]?.text ?? '';
  const next = clauses[index + 1]?.text;
  if (isOwnClaim(text) || (index === 0 && isBasedTag(text))) return true;
  if (index > 0 && isRelocationTail(bareClause(text), clauses[index - 1]?.text ?? '')) return true;
  if (isBareLive(text)) return next !== undefined && isOwnClaim(next);
  if (!isBareBase(text)) return false;
  // «Based in Moscow, open to relocation»: дальше речь о кандидате, а не о заводе.
  if (index === 0) {
    return next === undefined || isOwnClaim(next) || continuesClaim(next) || /^\s*\d/u.test(next);
  }
  const first = clauses[0]?.text ?? '';
  return index === 1 && /^I(?:\s+am|['’]m)\s+an?\s/u.test(first) && !aboutOthers(first);
}

/** Остаток английской фразы, потерявшей «I»; пустая строка — остаток не складывается во фразу. */
function withSubject(text: string, link: string, hadAm: boolean): string {
  if (/^I(?!\p{L})/u.test(text)) return text;
  if (EN_COMPLEMENT.test(text)) return `I am ${text}`;
  if (EN_VERB.test(text)) return `I ${text}`;
  const first = /^\p{L}+/u.exec(text)?.[0] ?? '';
  const verb = hadAm ? undefined : GERUNDS[first];
  if (verb) return `I ${verb}${text.slice(first.length)}`;
  if (/^\p{Ll}+ing$/u.test(first)) return `I am ${text}`;
  if (!/and/u.test(link) || !/^\p{Ll}/u.test(text)) return upperFirst(text);
  return hadAm ? '' : `I ${text}`;
}

const tailOf = (text: string, link: string, removed = '') =>
  /\p{L}/u.test(link) ? withOpenness(text, removed) : text;

function withoutClaimClauses(sentence: string): string {
  const clauses = clausesOf(sentence);
  const kept: Clause[] = [];
  let afterClaim = false;
  for (const [index, clause] of clauses.entries()) {
    if (isClaim(clauses, index)) {
      afterClaim = true;
      continue;
    }
    if (afterClaim && (EXPLAINS_CLAIM.test(clause.text) || continuesClaim(clause.text))) continue;
    kept.push(
      afterClaim
        ? {
            ...clause,
            text: tailOf(clause.text.replace(LINK_WORD, ''), clause.link, clauses[index - 1]?.text),
          }
        : clause,
    );
    afterClaim = false;
  }
  if (kept.length === clauses.length) return sentence;
  const text = kept
    .map(({ link, text: part }, index) => (index === 0 ? part : link + part))
    .join('')
    .trim();
  if (!/[\p{L}\d]/u.test(text)) return '';
  const lostSubject = /^\s*I(?!\p{L})/u.test(sentence) && kept[0] !== clauses[0];
  const hadAm = /^\s*I(?:\s+am|['’]m)(?!\p{L})/u.test(sentence);
  const rest = lostSubject
    ? withSubject(text, kept[0]?.link ?? '', hadAm)
    : ((kept[0] !== clauses[0] ? withForeignSubject(text, sentence) : null) ?? upperFirst(text));
  if (!rest) return '';
  const end = /[.!?…]$/u.test(rest) ? '' : (/[.!?…]{1,3}$/u.exec(sentence.trimEnd())?.[0] ?? '');
  return rest + end;
}

function cleanSentence(sentence: string): string {
  return isPlaceLabel(sentence)
    ? ''
    : withoutClaimClauses(withoutInnerFormat(withoutInnerPlace(sentence)));
}

/** Граница фразы; после «г.» и «ул.» фраза продолжается. */
const SENTENCE_BREAK = /(?<=[.!?…])(?<!(?:^|[\s(])(?:г|ул|стр|д)\.)(\s+)(?=[\p{Lu}\d«"“])/u;

function cleanSentences(line: string): string {
  const parts = line.split(SENTENCE_BREAK);
  return parts.reduce((text, part, index) => {
    if (index % 2 === 1) return text;
    const cleaned = cleanSentence(part);
    if (!cleaned) return text;
    return text ? text + (parts[index - 1] ?? ' ') + cleaned : cleaned;
  }, '');
}

const SEGMENT_BREAK = /\s+\|\s+/u;

/** Строка профиля «📍 Dubai-based | Available for Global Remote»: каждая часть сверяется отдельно. */
function cleanLine(line: string): string {
  const segments = line.split(SEGMENT_BREAK);
  if (segments.length === 1) return cleanSentences(line);
  const cleaned = segments.map((segment) => (isPlaceTag(segment) ? '' : cleanSentences(segment)));
  if (cleaned.every((segment, index) => segment === segments[index])) return line;
  return cleaned.filter((segment) => segment.trim() !== '').join(' | ');
}

/** Письмо без слов о том, где кандидат живёт, откуда и в каком формате работает. Чистый текст возвращается как есть. */
export function withoutResidence(body: string): string {
  const lines = body.split('\n');
  const cleaned = lines.map((line) => (line.trim() ? cleanLine(line) : line));
  if (cleaned.every((line, index) => line === lines[index])) return body;
  return (
    cleaned
      // Опустевший абзац уходит вместе со своей строкой.
      .filter((line, index) => line.trim() !== '' || lines[index]?.trim() === '')
      .join('\n')
      .replace(/\n(?:[ \t]*\n){2,}/gu, '\n\n')
      .trim()
  );
}

export function mentionsResidence(text: string): boolean {
  return withoutResidence(text) !== text;
}

const HEADLINE_BREAK = /(\s*[|•]\s*|\s+·\s+)/u;

/** Заголовок профиля для запроса письма: «COO | SaaS | Dubai · Remote» → «COO | SaaS». */
export function headlineWithoutResidence(headline: string): string {
  const parts = headline.split(HEADLINE_BREAK);
  return parts.reduce((text, part, index) => {
    if (index % 2 === 1 || isPlaceTag(part) || (parts.length > 1 && isHomePlace(part))) return text;
    const cleaned = withoutResidence(part);
    if (!cleaned.trim()) return text;
    return text ? text + (parts[index - 1] ?? ' ') + cleaned : cleaned;
  }, '');
}

/** Ответ экрану письма, сохранённый раньше: чистится показанный текст и письмо для сайта работодателя. */
export function pitchWithoutResidence<T>(pitch: T): T {
  if (typeof pitch !== 'object' || pitch === null) return pitch;
  const { emailPitch, atsCoverLetter } = pitch as {
    readonly emailPitch?: { readonly body?: unknown } | null;
    readonly atsCoverLetter?: unknown;
  };
  return {
    ...pitch,
    ...(typeof emailPitch?.body === 'string'
      ? { emailPitch: { ...emailPitch, body: withoutResidence(emailPitch.body) } }
      : {}),
    ...(typeof atsCoverLetter === 'string'
      ? { atsCoverLetter: withoutResidence(atsCoverLetter) }
      : {}),
  };
}
