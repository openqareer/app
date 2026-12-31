import type { MandateScope } from './atsMandate';
import { isOwnPolicyLabel, isOwnProcessingLabel } from './atsOwnConsent';

/**
 * B1012: обязательные галочки, которые кандидат поручил ставить за него (поручение v1.4): обработка
 * данных для отклика, правила и политика, верность сведений. Подпись разбирается по предложениям, и
 * каждое должно быть одним из этих видов: незнакомое предложение оставляет всю галочку кандидату.
 */
const MAX_LENGTH = 1_500;

/** Чего поручение не называет: одно такое слово в любом месте оставляет галочку кандидату. */
const NOT_MANDATED: readonly RegExp[] = [
  // Рассылки, резерв, хранение на будущее, другие вакансии.
  /marketing|newsletter|promotion|advertis|\bupdates?\b|job alerts?|talent (?:community|pool|network)|\bfuture\b|other (?:\S+ )?(?:roles?|positions?|jobs?|opportunit|vacanc)|\bretain|\bkeep\b|\bsms\b|\bmms\b|text messag|text(?:ing)? (?:me|you)|\bcalls?\b|contact(?:ed)? me|be contacted|receive|subscri/iu,
  /рассыл|реклам|новост|маркетинг|резерв|будущ|друг\S* вакан|хран(?:ить|ени)|получать|звонк|\bсмс\b|sms/iu,
  // Передача другим.
  /third[- ]part|partners?\b|affiliat|subsidiar|\bshar(?:e|ed|ing)\b|disclos|transfer|sell\b|\bagents?\b|previous employers?|references?\b/iu,
  /третьи|партн[её]р|передач|передава|аффилир/iu,
  // Проверки прошлого, отказ от прав, споры, обязательства, деньги.
  /investigat|background|criminal|convict|felon|\bdrug|medical|credit (?:check|report)|consumer report|arbitrat|waive|\bwaiver|release|liabilit|indemn|dispute|lawsuit|non-?compet|non-?solicit|confidentiality agreement|\bnda\b|at[- ]will|contract|\bfees?\b|\bpay(?:ment)?\b|\bcharge|\babide\b|\bcomply\b|salary|compensation|\boffer/iu,
  /судим|проверк|арбитраж|отказываюсь|ответственност|неразглаш|конкур|договор|оплат|плат[её]ж|зарплат|соблюда/iu,
  // Факты о самом кандидате и подпись.
  /authori[sz]|right to work|work(?:ing)? rights?|eligib|permit|visa|sponsor|citizen|\bage\b|years|\b1[68]\b|relocat|licen[cs]e|vaccin|disabilit|veteran|signature|sign(?:ed|ing)?\b|robot|captcha/iu,
  /право на работу|разрешени|виз[аыу]|граждан|\bлет\b|переезд|подпис|робот|инвалидн/iu,
  /\b(?:not|never|no longer|unless|except|don'?t)\b|(?<!\p{L})(?:не|кроме)(?!\p{L})/iu,
];

const AGREE = '(?:agree|consent|accept|acknowledge|confirm|understand|read|reviewed|согла|принима|ознаком|подтвержда)';
const DOCUMENT =
  '(?:terms\\b|conditions of use|(?:privacy|data protection|applicant|candidate|recruitment) (?:policy|notice|statement)|rules\\b|(?:site|website) policy|услови|правил|политик\\S* (?:конфиденциальности|обработки персональных данных))';
const TERMS = new RegExp(`${AGREE}.*${DOCUMENT}`, 'iu');

const PROCESSING =
  /(?:agree|consent|allow|соглас).*(?:process|collect|stor|обработк).*(?:data|information|данны[хе])/iu;

const TRUTH =
  /(?:certify|confirm|declare|attest|affirm|acknowledge|подтвержда|заявля|заверя).*(?:information|answers?|statements?|facts?|details|application|сведени|данны|информаци|ответ).*(?:true|accurate|correct|complete|truthful|верн|достовер|правдив|точн)/iu;
/** Продолжение заверения: чем грозят неверные сведения. */
const FALSE_ANSWERS =
  /^(?:i (?:also |further )?understand (?:that )?)(?:any )?(?:false|falsif|misrepresent|misleading|incomplete|untrue|inaccurate|omission|material omission).*(?:may|will|can|could) (?:result|lead)/iu;

export type MandatedLabel = 'processing' | 'terms' | 'truth';

const plain = (label: string): string =>
  label
    .replace(/\s+/gu, ' ')
    .replace(/\((?:required|обязательно)\)|this field is required/giu, ' ')
    .replace(/^[\s*✱]+|[\s*✱]+$/gu, '');

function kindOf(sentence: string, before: MandatedLabel | null): MandatedLabel | null {
  if (TRUTH.test(sentence)) return 'truth';
  if (FALSE_ANSWERS.test(sentence)) return before === 'truth' ? 'truth' : null;
  if (TERMS.test(sentence)) return 'terms';
  return PROCESSING.test(sentence) ? 'processing' : null;
}

/** Что поручено подтвердить этой подписью; `null` — решает кандидат. */
export function mandatedLabel(label: string): MandatedLabel | null {
  if (label.length > MAX_LENGTH) return null;
  const text = plain(label);
  if (NOT_MANDATED.some((pattern) => pattern.test(text))) return null;
  const sentences = text.split(/(?<=[.!?;])\s+/u).filter((part) => /\p{L}/u.test(part));
  const kinds = sentences.reduce<readonly (MandatedLabel | null)[]>(
    (known, sentence) => [...known, kindOf(sentence, known.at(-1) ?? null)],
    [],
  );
  if (kinds.length === 0 || kinds.includes(null)) return null;
  return kinds.includes('truth') ? 'truth' : kinds[0]!;
}

/** Обязательная галочка с этой подписью ставится без кандидата: та же граница у сервера и приложения. */
export const isTicked = (label: string, scope: MandateScope): boolean =>
  isOwnProcessingLabel(label) ||
  (scope.policy && isOwnPolicyLabel(label)) ||
  (scope.terms && mandatedLabel(label) !== null);
