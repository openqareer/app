export interface MailLink {
  readonly url: string;
  readonly label: string;
}
export interface Verification {
  readonly codes: readonly string[];
  readonly links: readonly string[];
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
const LINK_WORDS = /verif|activat|activar|ativar|aktivier|активир|reset|redefin|restablec|r[ée]initialis|passwor|парол/iu;
/** «Подтвердить» бывает и про интервью: такой ссылке нужны слова о почте или аккаунте. */
const CONFIRM_WORDS = /confirm|valida|best[äa]tig|подтверд/iu;
const ACCOUNT_WORDS = /e-?mail|correo|почт|account|conta\b|cuenta|compte|konto|аккаунт|уч[её]тн|regist|cadastro|inscri|зарегистр/iu;
/** Цифры и заглавные буквы с цифрой; допускается «123-456» и «123 456». */
const CODE = /(?<![\p{L}\d+#/.,:=_-])(?:\d{3}[- ]\d{3}|\d{4,8}|(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{4,8})(?![\p{L}\d/=_-]|[.,:]\d)/gu;
const YEAR = /^(?:19|20)\d{2}$/u;

function codesIn(text: string): string[] {
  const words = [...text.matchAll(CODE_WORDS)].map((match) => ({ start: match.index, end: match.index + match[0].length }));
  if (words.length === 0) return [];
  const near = [...text.matchAll(CODE)]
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

/** Что в письме похоже на подтверждение. Решает правилами; несколько находок возвращает все, выбор — не здесь. */
export function findVerification(input: { readonly subject: string; readonly text: string; readonly links: readonly MailLink[] }): Verification {
  return { codes: codesIn(`${input.subject}\n${input.text}`.slice(0, CODE_TEXT_MAX)), links: confirmationLinks(input.links) };
}

const URL_HOST = /^[("'<[]*(?:https?:\/\/)?((?:[\p{L}\d-]+\.)+\p{L}[\p{L}\d-]+)[/?#:]/iu;
const SECRET_LENGTH_MIN = 3;

/** Адрес — только имя сайта; слово с цифрой закрыто целиком: лишнее закрыть можно, код оставить нельзя. */
function maskedWord(word: string): string {
  const site = URL_HOST.exec(word.slice(0, 300))?.[1];
  if (site) return site;
  return /\d/u.test(word) && word.replace(/[^\p{L}\d]/gu, '').length >= SECRET_LENGTH_MIN ? '•••' : word;
}

/** Письмо видно в кабинете без кода и адресов ссылок: открытый кабинет не даёт войти на сайт компании. */
export function withoutSecrets(text: string, codes: readonly string[]): string {
  const hidden = codes.reduce((rest, code) => rest.replaceAll(code, '•••'), text);
  return hidden.replace(/\d(?:[^\S\n]?\d){3,}/gu, '•••').replace(/\S+/gu, maskedWord);
}
