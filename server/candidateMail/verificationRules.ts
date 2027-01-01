export interface MailLink {
  readonly url: string;
  readonly label: string;
}
export interface Verification {
  readonly codes: readonly string[];
  readonly links: readonly string[];
  /** В письме есть слова о коде; сам код мог быть записан так, что правила его не узнали. */
  readonly mentionsCode: boolean;
  /** Похоже на код или вход по ссылке, но не наверняка: письмо только закрывается, сам код и ссылку приложение не берёт. */
  readonly maybeAccess: boolean;
}

const BEFORE = 90;
const AFTER = 50;
/** Код пишут в начале письма; хвост переписки не просматриваем. */
const CODE_TEXT_MAX = 20_000;

/** Слова рядом с кодом: русский, английский, португальский, испанский, немецкий, французский. */
const CODE_WORDS = new RegExp(
  [
    '(?:verification|confirmation|security|one[- ]time|access|login|sign[- ]?in|activation)\\s+(?:code|passcode|pin|password)',
    'passcode|\\botp\\b|code\\s+(?:to\\s+(?:verify|confirm)|is\\b)|your\\s+code|enter\\s+(?:this|the)\\s+code',
    'код\\p{L}*\\s+(?:подтвержд|проверк|доступ|безопасн|для\\s+(?:вход|регистр))|одноразов\\p{L}+\\s+(?:код|пароль)|ваш\\s+код|введите\\s+код',
    'c[óo]digo\\s+(?:de\\s+)?(?:verifica|confirma|seguran|segurid|acces|valida)|seu\\s+c[óo]digo|(?:su|tu)\\s+c[óo]digo',
    '(?:best[äa]tigungs|sicherheits|verifizierungs|einmal|zugangs)-?code|ihr\\s+code|dein\\s+code',
    'code\\s+(?:de\\s+)?(?:v[ée]rification|confirmation|s[ée]curit[ée]|validation|d.acc[èe]s)|votre\\s+code',
  ].join('|'),
  'giu',
);
/** До трёх слов между «ваш» и «код»: обычно название сайта. */
const NAME = String.raw`(?:[\p{L}\d](?:[\p{L}\d&.'’-]{0,40}[\p{L}\d])?\s+){1,3}`;
/** Почтовый индекс, код страны, промокод, дресс-код, исходный код и код вакансии доступа не дают. */
const OTHER_BEFORE = '(?:zip|postal|post|country|area|city|state|region|promo|promotional|discount|coupon|voucher|gift|dress|source|job|vacancy|position|requisition|to|will|can)';
const OTHER_AFTER = String.raw`(?:postal|promo\p{L}*|source|fuente|fonte|vestimentaire|pays|(?:de\s+la|de|du|da|do|del)\s+(?:pa[ií]s|pays|[áa]rea|ciudad|cidade|ville|vestimenta|descuento|desconto|vaga|vacante|poste|offre|oferta))(?!\p{L})`;
const NAMED_CODE_WORDS = new RegExp(
  [
    String.raw`your\s+${NAME}(?<!(?<!\p{L})${OTHER_BEFORE}\s+)codes?(?!\p{L})`,
    String.raw`ваш\p{L}{0,3}\s+${NAME}(?<!(?:почтов|исходн|телефонн)\p{L}{1,3}\s+)код(?:а|у|ом)?(?!\p{L}|\s+(?:стран|город|регион|ваканс|товар))`,
    String.raw`(?:su|tu|seu|teu)\s+${NAME}c[óo]digo(?!\p{L}|\s+${OTHER_AFTER})`,
    String.raw`(?:ihr|dein)\p{L}{0,2}\s+(?:${NAME})?(?:[\p{L}\d]{1,40}-)?(?<!(?:dress|quell|source|promo|rabatt|gutschein|länder|landes|stellen|zip|post)[\s-]+)code(?!\p{L})`,
    String.raw`votre\s+${NAME}code(?!\p{L}|\s+${OTHER_AFTER})`,
  ].map((words) => String.raw`(?<!\p{L})${words}`).join('|'),
  'giu',
);
/** «emailLogin» и «weblogin» — вход, а «blogin», «catalog-in-pdf» и «design-in-berlin» — нет. */
const LOGIN_WORDS = /(?<!(?<!\p{L})[bv])login|(?<!\p{L})log(?:-|\s+)in(?!\p{L})|(?<!(?<!\p{L})(?:as|re|de|rede))sign[-_\s]?in(?!\p{L})|magic[-_\s]?link|(?<!\p{L})(?:войти|вход(?:а|у|ом)?|entrar|acessar|acceder|iniciar\s+sesi[óo]n|einloggen|anmelden|anmeldung|se\s+connecter|connexion)(?!\p{L})/iu;
const SECRET_PARAMETER = /(?:token|code|auth|secret)$/iu;
const SECRET_VALUE_MIN = 4;
const RANDOM_LENGTH_MIN = 20;
const LINK_WORDS = /verif|activat|activar|ativar|aktivier|активир|reset|redefin|restablec|r[ée]initialis|passwor|парол/iu;
/** «Подтвердить» бывает и про интервью: такой ссылке нужны слова о почте или аккаунте. */
const CONFIRM_WORDS = /confirm|valida|best[äa]tig|подтверд/iu;
const ACCOUNT_WORDS = /e-?mail|correo|почт|account|conta\b|cuenta|compte|konto|аккаунт|уч[её]тн|regist|cadastro|inscri|зарегистр/iu;
/** Цифры и заглавные буквы с цифрой; допускается «123-456» и «123 456». */
const CODE = /(?<![\p{L}\d+#/.,:=_-])(?:\d{3}[- ]\d{3}|\d{4,8}|(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{4,8})(?![\p{L}\d/=_-]|[.,:]\d)/gu;
/** Только чтобы закрыть письмо, поэтому шире: «code:482913», «k7m4x9», «G-482913», «AB12-CD34», «482 913», «4 8 2 9 1 3». */
const CODE_LIKE = /(?<![\p{L}\d/=_-])(?:(?=[A-Z-]{0,8}\d)[A-Z\d]{4,8}|[A-Z]{1,3}-\d{4,8}|(?=[A-Z-]{0,8}\d)[A-Z\d]{3,5}(?:-[A-Z\d]{3,5}){1,3}|\d{3} \d{3}|\d(?: \d){3,7})(?![\p{L}\d/=_-])/giu;
const YEAR = /^(?:19|20)\d{2}$/u;

function codesIn(text: string, named: RegExp = CODE_WORDS, shape: RegExp = CODE): string[] {
  const words = [...text.matchAll(named)].map((match) => ({ start: match.index, end: match.index + match[0].length }));
  if (words.length === 0) return [];
  const near = [...text.matchAll(shape)]
    .filter((match) => {
      const start = match.index;
      const end = start + match[0].length;
      return words.some((word) => (start >= word.end ? start - word.end <= BEFORE : word.start >= end && word.start - end <= AFTER));
    })
    .map((match) => match[0].replace(/[- ]/gu, ''))
    .filter((code) => !YEAR.test(code));
  return [...new Set(near)];
}

function isAccessLink(path: string, label: string): boolean {
  const words = `${path} ${label}`;
  return LINK_WORDS.test(words) || (CONFIRM_WORDS.test(words) && ACCOUNT_WORDS.test(words));
}

function confirmationLinks(links: readonly MailLink[]): string[] {
  const found = links.flatMap(({ url, label }) => {
    const parsed = URL.canParse(url) ? new URL(url) : null;
    if (!parsed || parsed.protocol !== 'https:' || parsed.username || parsed.password) return [];
    return isAccessLink(parsed.pathname, label) ? [parsed.toString()] : [];
  });
  return [...new Set(found)];
}

/** Случайная строка, а не слова из адреса страницы: буквы и цифры в ней вперемешку. */
const isRandom = (piece: string): boolean =>
  piece.length >= RANDOM_LENGTH_MIN && (/^\d+$/u.test(piece) || [...piece.matchAll(/(?<=[a-z])\d|(?<=\d)[a-z]/giu)].length > 1);

/** Слова «войти» мало: обычная страница входа ничего не открывает. Одного параметра тоже: он есть у отписки и у записи на интервью. */
function isLoginLink({ url, label }: MailLink): boolean {
  const parsed = URL.canParse(url) ? new URL(url) : null;
  if (!parsed || !LOGIN_WORDS.test(`${parsed.pathname} ${label}`)) return false;
  if ([...parsed.searchParams].some(([name, value]) => SECRET_PARAMETER.test(name) && value.length >= SECRET_VALUE_MIN)) return true;
  return `${parsed.pathname}${parsed.search}${parsed.hash}`.split(/[^\w-]+/u).some(isRandom);
}

/** Что в письме похоже на подтверждение. Решает правилами; несколько находок возвращает все, выбор — не здесь. */
export function findVerification(input: { readonly subject: string; readonly text: string; readonly links: readonly MailLink[] }): Verification {
  const text = `${input.subject}\n${input.text}`.slice(0, CODE_TEXT_MAX);
  return {
    codes: codesIn(text),
    links: confirmationLinks(input.links),
    mentionsCode: text.search(CODE_WORDS) >= 0,
    maybeAccess: codesIn(text.replace(/\s+/gu, ' '), NAMED_CODE_WORDS, CODE_LIKE).length > 0 || input.links.some(isLoginLink),
  };
}

const URL_HOST = /^[("'<[]*(?:https?:\/\/)?((?:[\p{L}\d-]+\.)+\p{L}[\p{L}\d-]+)[/?#:]/iu;
const SECRET_LENGTH_MIN = 3;

/** Адрес — только имя сайта; слово с цифрой закрыто целиком. */
function maskedWord(word: string): string {
  const site = URL_HOST.exec(word.slice(0, 300))?.[1];
  if (site) return site;
  return /\d/u.test(word) && word.replace(/[^\p{L}\d]/gu, '').length >= SECRET_LENGTH_MIN ? '•••' : word;
}

const MONTH = '(?:янв|фев|мар|апр|ма[йя]|июн|июл|авг|сен|окт|ноя|дек|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|jän|mär|mai|okt|dez|janv|févr|avr|juin|juil|août|déc|ene|abr|ago|dic|fev|set|out)\\p{L}*\\.?';
const DAY = '(?:0?[1-9]|[12]\\d|3[01])';
const MONTH_NUMBER = '(?:0?[1-9]|1[0-2])';
const YEAR_NUMBER = '(?:19|20)\\d{2}';
const CLOCK = '(?:[01]?\\d|2[0-3])[:.][0-5]\\d(?:\\s?[ap]\\.?m\\.?)?|(?:0?[1-9]|1[0-2])\\s?[ap]\\.?m\\.?|(?:[01]?\\d|2[0-3])[hч]|(?:0?[1-9]|1[0-2])[-–—](?:0?[1-9]|1[0-2])\\s?[ap]\\.?m\\.?';
/** Даты, время, часовой пояс и телефон: ради них письмо и читают. Телефон — с «+», скобками или кодом страны и дефисами. */
const DETAILS = [
  `${YEAR_NUMBER}([-/])(?:0[1-9]|1[0-2])\\1(?:0[1-9]|[12]\\d|3[01])(?:T(?:[01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?(?:Z|[+-]\\d{2}:?\\d{2})?)?`,
  `${DAY}([./])${MONTH_NUMBER}\\2(?:${YEAR_NUMBER}|\\d{2})`,
  `${MONTH_NUMBER}/${DAY}/(?:${YEAR_NUMBER}|\\d{2})`,
  `${DAY}-${MONTH}-${YEAR_NUMBER}`,
  `${DAY}(?:st|nd|rd|th|\\.)?\\s(?:de\\s|of\\s)?${MONTH},?(?:\\s(?:de\\s)?${YEAR_NUMBER})?`,
  `${MONTH}\\s${DAY}(?:st|nd|rd|th)?,?(?:\\s${YEAR_NUMBER})?`,
  `(?:${CLOCK})(?:\\s?[-–—]\\s?(?:${CLOCK}))?(?:МСК|MSK|UTC|GMT)?`,
  '(?:GMT|UTC|МСК|MSK)\\s?[+−-]\\s?\\d{1,2}(?::[0-5]\\d)?',
  '\\+\\d(?:[ ().\\u00a0-]{0,2}\\d){9,13}',
  '(?:[78][ -]?)?\\(\\d{3,5}\\)[ -]?\\d{2,3}[ -]\\d{2}[ -]?\\d{2}',
  '8[ -]\\d{3}[ -]\\d{3}[ -]\\d{2}[ -]\\d{2}',
  '[78]9\\d{9}',
  '(?:1[ -])?[2-9]\\d{2}-\\d{3}-\\d{4}',
].join('|');
/** Только отдельно стоящие: дата внутри адреса ссылки остаётся частью ссылки. */
const KEPT = new RegExp(`(?<=(?:^|\\s)[("«]?)(?:${DETAILS})(?=[)"»,.;:!?]*(?:\\s|$))`, 'giu');

/** Ссылка на встречу входа в аккаунт не даёт, а без неё на интервью не попасть. Только адреса самих встреч. */
const MEETINGS: readonly (readonly [host: string, path: RegExp])[] = [
  ['zoom.us', /^\/(?:j|w|my)\/[\w.-]+$/u],
  ['meet.google.com', /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/u],
  ['teams.microsoft.com', /^\/(?:l\/meetup-join|meet)\//u],
  ['teams.live.com', /^\/meet\//u],
  ['webex.com', /^\/(?:meet|join)\//u],
  ['telemost.yandex.ru', /^\/j\/\d+$/u],
  ['calendly.com', /^\/(?!users|app|login|signup|invitation)[\w-]+\/[\w-]+$/u],
];
const MEETING_WORD = /^[("'<[«]*(https:\/\/[^\s<>|,"'«»]{1,2000}?)[)"'>\]».,;:!?]*$/u;
const ACCESS_PARAMETER = /token|code|zak|auth|secret/iu;

function isMeeting(word: string, accessLinks: readonly string[]): boolean {
  const address = MEETING_WORD.exec(word)?.[1];
  if (!address || address.lastIndexOf('https:') > 0 || !URL.canParse(address)) return false;
  const url = new URL(address);
  if (url.username || url.password || accessLinks.includes(url.toString())) return false;
  if ([...url.searchParams.keys()].some((name) => ACCESS_PARAMETER.test(name))) return false;
  return MEETINGS.some(([host, path]) => (url.hostname === host || url.hostname.endsWith(`.${host}`)) && path.test(url.pathname));
}

/**
 * Письмо видно в кабинете без кода и адресов ссылок: открытый кабинет не даёт войти на сайт компании.
 * Прочие числа тоже закрыты: код бывает записан так, что правила его не узнали.
 */
export function withoutSecrets(text: string, { codes, links }: Verification): string {
  const known = new Set(codes);
  const masked = (part: string): string =>
    part.replace(/[A-Z\d]+/giu, (word) => (known.has(word) ? '•••' : word))
      .replace(/\d(?:[^\S\n]?\d){3,}/gu, '•••')
      .replace(/\S+/gu, maskedWord);
  const meetings = [...text.matchAll(/\S+/gu)].filter((match) => isMeeting(match[0], links));
  const shown = [...text.matchAll(KEPT), ...meetings]
    .map((match) => ({ start: match.index, value: match[0] }))
    .filter(({ value }) => !known.has(value.replace(/[^\p{L}\d]/gu, '')))
    .sort((one, other) => one.start - other.start);
  const parts = shown.map(({ start, value }, index) => {
    const from = index === 0 ? 0 : shown[index - 1].start + shown[index - 1].value.length;
    return masked(text.slice(from, start)) + value;
  });
  const last = shown.at(-1);
  return parts.join('') + masked(text.slice(last ? last.start + last.value.length : 0));
}
