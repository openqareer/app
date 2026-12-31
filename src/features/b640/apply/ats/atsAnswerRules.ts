import type { FormAnswerKey, FormAnswers } from '../../../../../shared/formAnswers';
import type { MandateScope } from './atsMandate';
import { isTicked, mandatedLabel, plainLabel } from './atsMandatedLabel';

/**
 * B1012: вопросы, на которые кандидат ответил один раз в «Настроить». Подпись делится на предложения, и
 * каждое должно совпасть целиком; одно незнакомое — и на весь вопрос отвечает кандидат.
 */
const LABEL_MAX = 600;

const WHO = '(?:the (?:company|employer)|this (?:company|employer)|you|your company)';
// Запрос рекомендаций может касаться и нынешнего работодателя: на него отвечает кандидат.
const CHECKS = '(?:a |any |all )?(?:(?:pre-?employment|employment|criminal|standard) )?background (?:checks?|screening|investigation)';
const FORMER = '(?:my |all )?(?:previous|former|past|prior) employers?';
const YEARS = '(?:18|eighteen)(?: \\(18\\))?(?: years?(?: of age| old)?)?(?: (?:or|and) (?:older|over))?(?: years?(?: of age| old)?)?';
const DISPUTES = '(?:any |all )?(?:(?:employment|legal)(?:-related)? )?(?:disputes?|claims?)(?: (?:arising (?:out of|from)|related to|relating to) (?:my )?(?:application|employment)(?: (?:or|and) (?:application|employment))?)?';
const ABOUT = '(?: (?:about|regarding|related to|concerning) (?:my|your|this|the) (?:job )?application)';
const TEXTS = '(?:sms|text messages?|sms messages?|texts?|sms/text messages?|sms text messages?)';
const POLICIES = "(?:(?:the |your )?(?:company|employer)(?:'s|’s)?|your|all company) (?:rules(?: and (?:policies|regulations))?|policies(?: and (?:rules|procedures))?|code of conduct)";

const PATTERNS: Readonly<Record<FormAnswerKey, readonly string[]>> = {
  background: [
    `(?:are you|would you be) willing to (?:undergo|submit to|complete|consent to) ${CHECKS}\\??`,
    `do you (?:consent|agree) to (?:undergo(?:ing)? |submit to )?${CHECKS}\\??`,
    `i (?:hereby )?(?:consent to|agree to|agree to undergo|authorize) ${CHECKS}`,
    `i (?:hereby )?authorize ${WHO} to (?:conduct|perform|run|carry out) ${CHECKS}`,
    `i (?:hereby )?(?:authorize|permit|allow) ${WHO} to contact ${FORMER}(?: for (?:a )?references?)?`,
    `may we contact (?:your )?(?:previous|former|past|prior) employers?(?: for (?:a )?references?)?\\??`,
    '(?:я )?(?:согласен|согласна|даю согласие) (?:на|с) (?:проверку|проверкой) (?:биографии|анкетных данных)',
  ],
  companyRules: [
    `i (?:hereby )?agree to (?:comply with|follow|abide by) ${POLICIES}`,
    `do you agree to (?:comply with|follow|abide by) ${POLICIES}\\??`,
    'i (?:hereby )?agree (?:to keep (?:all |any )?confidential information confidential|not to disclose (?:any )?confidential information)(?: received)? during the (?:selection|hiring|recruitment|interview) process',
    '(?:я )?(?:согласен|согласна) не разглашать конфиденциальную информацию(?:, полученную)? (?:во время|в ходе) отбора',
  ],
  arbitration: [
    `i (?:hereby )?agree (?:to (?:resolve|submit|settle) ${DISPUTES} (?:through|by|to|via) |to )(?:final and )?(?:binding |mandatory )?arbitration`,
    `do you agree to (?:(?:resolve|submit|settle) ${DISPUTES} (?:through|by|to|via) )?(?:final and )?(?:binding |mandatory )?arbitration\\??`,
  ],
  adult: [
    `are you (?:at least |over (?:the age of )?|above (?:the age of )?)?${YEARS}\\??`,
    `i (?:certify|confirm|declare) (?:that )?i am (?:at least |over (?:the age of )?)?${YEARS}`,
    '(?:вам|мне) (?:уже )?(?:есть|исполнилось) 18(?: лет)?\\??',
  ],
  sms: [
    `(?:do we|may we|can we) have (?:your )?permission to text you${ABOUT}\\??`,
    `(?:may|can) we (?:text|sms) you${ABOUT}\\??`,
    `do you (?:consent|agree) to (?:receive|receiving) ${TEXTS}${ABOUT}\\??`,
    `i (?:consent|agree) to (?:receive|receiving) ${TEXTS}(?: from ${WHO})? (?:about|regarding|related to|concerning) my (?:job )?application`,
  ],
};
const RULES = (Object.keys(PATTERNS) as FormAnswerKey[]).map(
  (key) => [key, PATTERNS[key].map((pattern) => new RegExp(`^${pattern}$`, 'iu'))] as const,
);

const keyOf = (sentence: string): FormAnswerKey | null =>
  RULES.find(([, patterns]) => patterns.some((pattern) => pattern.test(sentence)))?.[0] ?? null;

const sentencesOf = (label: string): readonly string[] =>
  plainLabel(label).split(/(?<=[.?;])\s+/u).map((part) => plainLabel(part).replace(/[;.]$/u, '')).filter(Boolean);

/** Соседнее предложение, которое поручение и так разрешает; верность сведений решается своим правилом. */
const isAllowed = (sentence: string, scope: MandateScope): boolean =>
  isTicked(sentence, scope) && mandatedLabel(sentence) !== 'truth';

/**
 * Какие сохранённые ответы нужны этой подписи; `null` — вопрос не из них. Отвечать ими разрешает только
 * поручение v1.4.
 */
export function savedAnswerKeys(label: string, scope: MandateScope): readonly FormAnswerKey[] | null {
  if (!scope.terms || label.length > LABEL_MAX) return null;
  const parts = sentencesOf(label).map((sentence) => keyOf(sentence) ?? (isAllowed(sentence, scope) ? 'mandate' : null));
  if (parts.length === 0 || parts.includes(null)) return null;
  const keys = [...new Set(parts.flatMap((part) => (part === null || part === 'mandate' ? [] : [part])))];
  return keys.length > 0 ? keys : null;
}

/** `yes` и `no` — что ответить; `missing` — чего кандидат ещё не сказал; `null` — решает он сам. */
const ASKS = /^(?:do|may|can) (?:we|you) /iu;
export type SavedAnswer = 'yes' | 'no' | { readonly missing: readonly FormAnswerKey[] } | null;

export function savedAnswer(label: string, answers: FormAnswers, scope: MandateScope): SavedAnswer {
  const keys = savedAnswerKeys(label, scope);
  if (!keys) return null;
  const missing = keys.filter((key) => answers[key] === undefined);
  if (missing.length > 0) return { missing };
  if (keys.every((key) => answers[key])) return 'yes';
  // Отказ сообщается работодателю, только если весь вопрос о SMS; «нет» под утверждением решает кандидат.
  return keys.length === 1 && keys[0] === 'sms' && ASKS.test(plainLabel(label)) ? 'no' : null;
}
