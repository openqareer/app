import { namesPlace } from './letterPlaces';

/**
 * B946, решение владельца 24.12: письмо не говорит, где кандидат живёт, откуда и в каком формате работает,
 * есть ли у него право на работу. Такие слова убираются из текста, отклик из-за них не останавливается.
 * Города и страны в опыте («Fishance в Малайзии», «a factory located in Penang») остаются.
 */

const NOT_LETTER_BEFORE = String.raw`(?<!\p{L})`;
const NOT_LETTER_AFTER = String.raw`(?!\p{L})`;
const PLACE_NAME = String.raw`(?:the\s+)?\p{Lu}[\p{L}.'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)*(?:,\s+\p{Lu}[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]+)*)?`;

const RU_FORMAT = String.raw`(?:удал[её]нно|дистанционно|гибридно|на\s+удал[её]нке|(?:в|из)\s+офис\p{L}*|из\s+дома|(?:удал[её]нн|дистанционн|гибридн|офисн)\p{L}*\s+(?:работ|формат|режим|занятост)\p{L}*)`;
const EN_FORMAT = String.raw`(?:remote(?:ly)?|hybrid|on-?site|in[ -]office|from home)(?=\s*(?:[.,;!)]|$)|\s+(?:or|and|from|for|in|if|work|roles?|positions?|format|basis|setup|jobs?|opportunit|arrangement))`;

/** Части фразы, которые целиком о месте жительства, формате работы или праве на работу. */
const CLAIMS: readonly RegExp[] = [
  new RegExp(`${NOT_LETTER_BEFORE}(?:живу|проживаю|базируюсь)${NOT_LETTER_AFTER}`, 'iu'),
  /(?<!\p{L})[Нн]ахожусь\s+(?:\p{Ll}+\s+)?(?:в|во|на)\s+(?:г\.\s*|город\p{L}*\s+)?\p{Lu}/u,
  /(?<!\p{L})(?:место\s+жительства|город\s+проживания|мой\s+город)(?!\p{L})/iu,
  /(?<!\p{L})(?:[Рр]аботаю|[Пп]ишу)\s+(?:\p{Ll}+\s+)?из\s+(?:г\.\s*)?\p{Lu}/u,
  new RegExp(`${NOT_LETTER_BEFORE}работаю\\s+(?:\\p{L}+\\s+)?${RU_FORMAT}`, 'iu'),
  new RegExp(
    `${NOT_LETTER_BEFORE}(?:готов\\p{L}*|могу|хочу|хотел\\p{L}*|планирую|предпочитаю)\\s+(?:\\p{L}+\\s+)?работать\\s+(?:как\\s+)?${RU_FORMAT}`,
    'iu',
  ),
  new RegExp(
    `${NOT_LETTER_BEFORE}(?:готов\\p{L}*\\s+к|открыт\\p{L}*\\s+к|рассматриваю|предпочитаю|ищу|интересует|подходит)\\s+(?:\\p{L}+\\s+)?${RU_FORMAT}`,
    'iu',
  ),
  /^\s*(?:(?:мой\s+)?часовой\s+пояс|(?:my\s+)?time\s?zone)(?!\p{L})/iu,
  /\bI(?:\s+am|['’]m)?\s+(?:(?:currently|now|also|presently|permanently)\s+)?(?:live|living|reside|residing|based|located)\s+(?:in|out of|near|between)\b/iu,
  /^\s*(?:(?:am|and|currently|now)\s+)*(?:living|residing|live|reside|based|located)\s+(?:in|out of)\s+(?:the\s+)?\p{Lu}/u,
  /\b(?:my\s+(?:home|base)\s+is\s+in|I\s+am\s+a\s+resident\s+of|resident\s+of)\b/iu,
  new RegExp(
    `^\\s*(?:and\\s+)?(?:I\\s+|I['’]m\\s+|am\\s+)?(?:am\\s+)?(?:(?:currently|now|can|also|already)\\s+)*work(?:ing)?\\s+(?:(?:fully|entirely|100%)\\s+)?${EN_FORMAT}`,
    'iu',
  ),
  new RegExp(
    `\\b(?:open|available|ready|able|willing|happy|prefer|looking|comfortable)\\b[^,.;]*\\b${EN_FORMAT}`,
    'iu',
  ),
  /authori[sz]ed to work|right to work|eligible to work|work (?:permit|authori[sz]ation|visa)|visa sponsorship|residence (?:permit|visa)|golden visa|прав\p{L}* на работу|разрешени\p{L}* на работу|рабоч\p{L}* виз|вид\p{L}* на жительство/iu,
];
/** «Работаю в Дубае» — о кандидате, «Работаю в Малайзии директором Fishance» — опыт. */
const WORKS_IN = /(?<!\p{L})[Рр]аботаю\s+(?:\p{Ll}+\s+)?в\s+(\p{Lu}[\p{L}\s-]*?)[\s.!…]*$/u;

const ORGANISATION =
  /\b(?:compan|firm|start-?up|group|team|business|client|customer|holding|plant|factory|office|provider|operator|bank|agency|manufacturer|retailer|vendor|distributor|employer|subsidiary|organi[sz]ation|enterprise|platform|project)\w*/iu;

function claims(clause: string): boolean {
  const worksIn = WORKS_IN.exec(clause)?.[1];
  return (
    CLAIMS.some((claim) => claim.test(clause)) || (worksIn !== undefined && namesPlace(worksIn))
  );
}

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
  /^((?:.*?\b(?:I am|I['’]m|as)\s+(?:\p{L}+\s+){0,3}?)??)(?:(an?|the|your)\s+)?(\p{Lu}[\p{L}]*(?:[ -]\p{Lu}[\p{L}]*)*)-based,?\s+(.*)$/su;
const LEADING_BASE = new RegExp(
  `^(?:(?:Currently|Now|Presently)\\s+)?(?:[Bb]ased|[Ll]ocated|[Ll]iving|[Rr]esiding)\\s+in\\s+${PLACE_NAME},\\s+(?=I\\b|I['’])`,
  'u',
);
const SELF_BASED = new RegExp(
  `^(.*?\\b(?:I am|I['’]m|[Aa]s)\\s+an?\\s+)([^.,;]{1,80}?),?\\s+(?:currently\\s+)?(?:based|located|living|residing)\\s+in\\s+${PLACE_NAME}(.*)$`,
  'su',
);

/** Слова о месте внутри нужной фразы: «a Dubai-based COO with 15 years…» → «a COO with 15 years…». */
function withoutInnerPlace(sentence: string): string {
  const led = sentence.replace(LEADING_BASE, '');
  const based = PLACE_BASED.exec(led);
  if (based) {
    const [, lead = '', article, place = '', rest = ''] = based;
    const owner = rest.split(/\s+/u).slice(0, 4).join(' ');
    if (namesPlace(place) && !ORGANISATION.test(owner)) {
      return upperFirst(lead + (article ? withArticle(article, rest) : rest));
    }
  }
  const self = SELF_BASED.exec(led);
  if (!self || ORGANISATION.test(self[2] ?? '')) return led;
  return `${self[1]}${self[2]}${self[3]}`;
}

/** Без этих слов продолжение фразы не стоит само: «живу в Дубае, поэтому…». */
const CONNECTED =
  /^(?:поэтому|потому|что|чтобы|где|откуда|а|но|так|благодаря|which|where|so|therefore|but|because|giving|allowing|making)(?!\p{L})/iu;
const PREDICATE =
  /(?<!\p{L})(?:\p{L}{2,}(?:ю|юсь|усь|[жчшщ]у|ил|ел|ёл|ал|ял|ила|ела|ала|яла|лся|лась)|веду|могу|хочу|буду|пишу|готов\p{L}*|I|I['’]\p{L}+|am|have|had|led|lead|built|build|run|ran|can|will|would|bring|manage|oversee|help|know|\p{L}{3,}ed)(?!\p{L})/u;
const PLACE_LIKE = /^\s*(?:\p{Lu}[\p{L}'’-]*\s*)+[.!]?\s*$/u;
const FORMAT_LIKE = /офис|гибрид|удал[её]н|дистанц|remote|office|hybrid|on-?site|home/iu;
const CLAUSE_BREAK = /(,\s+(?:и|and)\s+|[,;]\s+|\s+[—–]\s+|\s+(?:и|а также|and)\s+)/u;

/** Хвост убранной части: её продолжение без своего сказуемого. */
function belongsToRemoved(clause: string, link: string, hasKept: boolean): boolean {
  if (CONNECTED.test(clause)) return true;
  if (PREDICATE.test(clause)) return false;
  return !hasKept || /\p{L}/u.test(link) || PLACE_LIKE.test(clause) || FORMAT_LIKE.test(clause);
}

function withoutClaimClauses(sentence: string): string {
  const parts = sentence.split(CLAUSE_BREAK);
  const kept: string[] = [];
  let afterRemoved = false;
  let changed = false;
  for (let index = 0; index < parts.length; index += 2) {
    const clause = parts[index] ?? '';
    const link = index === 0 ? '' : (parts[index - 1] ?? '');
    if (claims(clause) || (afterRemoved && belongsToRemoved(clause, link, kept.length > 0))) {
      afterRemoved = true;
      changed = true;
      continue;
    }
    afterRemoved = false;
    kept.push(kept.length === 0 ? clause : link + clause);
  }
  if (!changed) return sentence;
  const text = kept.join('').trim();
  if (!text) return '';
  const lostSubject = /^\s*I\b/u.test(parts[0] ?? '') && !/^I\b/u.test(text);
  // «I live in Dubai, working with…»: без начала остаток не фраза.
  if (lostSubject && /^\p{L}+ing(?!\p{L})/u.test(text)) return '';
  const end = /[.!?…]$/u.test(text) ? '' : (/[.!?…]+\s*$/u.exec(sentence)?.[0].trim() ?? '');
  return (lostSubject ? `I ${text}` : upperFirst(text)) + end;
}

function cleanSentence(sentence: string): string {
  const inner = withoutInnerPlace(sentence);
  return withoutClaimClauses(inner);
}

/** Граница фразы; после «г.» и «ул.» фраза продолжается. */
const SENTENCE_BREAK = /(?<=[.!?…])(?<!(?:^|[\s(])(?:г|ул|стр|д)\.)(\s+)(?=[\p{Lu}\d«"“])/u;

function cleanLine(line: string): string {
  const parts = line.split(SENTENCE_BREAK);
  return parts.reduce((text, part, index) => {
    if (index % 2 === 1) return text;
    const cleaned = cleanSentence(part);
    if (!cleaned) return text;
    return text ? text + (parts[index - 1] ?? ' ') + cleaned : cleaned;
  }, '');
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
