import {
  QUESTIONNAIRE_MAX_QUESTIONS,
  type AtsFormInput,
  FORM_URL_MAX_LENGTH,
  QUESTION_LINKS_MAX,
  type QuestionnaireQuestion,
} from '../../../../../shared/applicationQuestionnaire';
import { acceptedNumber, isBadNumber } from '../../../../../shared/questionnaireNumber';
import { answerOf, type AnswerDraft } from '../model/formModel';
import { choiceValues } from '../model/choiceModel';
import {
  categoryOf,
  declines,
  isCoverLetter,
  isCoverLetterFile,
  isOwnProcessing,
  isResumeFile,
  mandatedValue,
} from './atsFieldPlan';
import type { AtsField, AtsOption } from './atsFormTypes';
import { identityOf, type IdentityFacts } from './atsIdentity';

/** B787: вопросы формы работодателя для шага «Анкета» и ответы шага — обратно в поля формы. */
const YES = 'Да';
const NO = 'Нет';
const TEXT_MAX = 500;
const OPTION_MAX = 200;
const OPTIONS_MAX = 300;
const OPTIONS_TOTAL_MAX = 1_500;
const ANSWER_MAX = 4_000;

/** Как сервер хранит чужой текст: без управляющих символов и лишних пробелов. */
const tidy = (text: string): string =>
  text
    .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();

const clip = (text: string, max: number): string =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

/** 53-битный хеш строки: идентификатору вопроса хватает, в адреса и ключи он безопасен. */
function hash(text: string, seed: number): string {
  let high = 0xdeadbeef ^ seed;
  let low = 0x41c6ce57 ^ seed;
  for (const char of text) {
    const code = char.codePointAt(0)!;
    high = Math.imul(high ^ code, 2654435761);
    low = Math.imul(low ^ code, 1597334677);
  }
  high = Math.imul(high ^ (high >>> 16), 2246822507) ^ Math.imul(low ^ (low >>> 13), 3266489909);
  low = Math.imul(low ^ (low >>> 16), 2246822507) ^ Math.imul(high ^ (high >>> 13), 3266489909);
  return (4294967296 * (2097151 & low) + (high >>> 0)).toString(16);
}

/** Вопрос Greenhouse и Teamtailor несёт тот же номер, что в открытом списке: ответ не спрашивается дважды. */
export function questionIdOf(field: AtsField): string {
  const open = /^(?:id|name):(question_\d{1,20}(?:\[\])?)$/u.exec(field.key)?.[1];
  if (open) return open;
  if (field.question && /^\d{1,20}$/u.test(field.question)) return `teamtailor_${field.question}`;
  const text = JSON.stringify([field.key, tidy(field.label)]);
  return `ats-${hash(text, 1)}${hash(text, 2)}`;
}

const isChecks = (field: AtsField): boolean => field.kind === 'checkbox_group';

/** Варианты вопроса: без пустой строки-подсказки списка и повторов. */
function optionsOf(field: AtsField): readonly AtsOption[] {
  const seen = new Set<string>();
  return field.options.filter((option) => {
    const label = tidy(option.label);
    if (!label || seen.has(label) || (field.kind === 'select' && option.value === '')) return false;
    seen.add(label);
    return true;
  });
}

function isAsked(field: AtsField): boolean {
  const category = categoryOf(field);
  if (field.kind === 'file' || field.kind === 'password' || category === 'marketing') return false;
  if (isCoverLetter(field) || field.signs || mandatedValue(field)) return false;
  // Без подписи спросить нечего: необязательное поле остаётся пустым.
  if (!field.required && !tidy(field.label)) return false;
  if (field.kind === 'checkbox') {
    if (category === 'processing') return field.required && !isOwnProcessing(field);
    return category === 'fact' || category === 'composite' || field.required;
  }
  if (category === 'demographic') return field.required && !declines(field);
  if (category === 'processing') return field.required;
  return true;
}

/** Поля, которые на форме — одна строка. */
const SINGLE_LINE: ReadonlySet<AtsField['kind']> = new Set([
  'text',
  'email',
  'tel',
  'url',
  'number',
  'range',
  'date',
]);

/** Поле берёт только число: `number` и ползунок. */
export const isNumeric = (field: AtsField): boolean =>
  field.kind === 'number' || field.kind === 'range';

function shapeOf(
  field: AtsField,
): Pick<
  QuestionnaireQuestion,
  'kind' | 'options' | 'multiple' | 'singleLine' | 'date' | 'numeric' | 'limits'
> {
  if (field.kind === 'checkbox') {
    return field.required
      ? { kind: 'choice', options: [YES], multiple: true }
      : { kind: 'choice', options: [YES, NO] };
  }
  const options = optionsOf(field).map((option) => tidy(option.label));
  if (options.length === 0) {
    if (field.kind === 'date') return { kind: 'text', singleLine: true, date: true };
    if (isNumeric(field)) {
      const limits = field.limits ? { limits: field.limits } : {};
      return { kind: 'text', singleLine: true, numeric: true, ...limits };
    }
    return SINGLE_LINE.has(field.kind) ? { kind: 'text', singleLine: true } : { kind: 'text' };
  }
  return { kind: 'choice', options, ...(isChecks(field) ? { multiple: true } : {}) };
}

/** Поля, о которых спрашивает «Анкета». */
export const askedFields = (fields: readonly AtsField[]): readonly AtsField[] =>
  fields.filter(isAsked);

/** Документы у галочки-согласия: только https, чтобы открыть их во внешнем браузере. */
function linksOf({ kind, anchors = [] }: AtsField): Pick<QuestionnaireQuestion, 'links'> {
  if (kind !== 'checkbox') return {};
  const links = anchors
    .map(({ url, text }) => ({ url, text: clip(tidy(text), OPTION_MAX) }))
    .filter(
      ({ url, text }) => text && url.startsWith('https://') && url.length <= FORM_URL_MAX_LENGTH,
    )
    .slice(0, QUESTION_LINKS_MAX);
  return links.length > 0 ? { links } : {};
}

/** Вопросы для «Анкеты»; известное из профиля уже стоит ответом. */
export function atsFormInput(
  url: string,
  fields: readonly AtsField[],
  facts: IdentityFacts,
): AtsFormInput {
  return {
    url,
    questions: askedFields(fields).map((field) => {
      const value = identityOf(field, fields, facts);
      const known = value ? tidy(value) : '';
      return {
        id: questionIdOf(field),
        text: clip(tidy(field.label), TEXT_MAX),
        required: field.required,
        ...shapeOf(field),
        ...linksOf(field),
        ...(known ? { known } : {}),
      };
    }),
  };
}

/** Обязательная подписка или реклама. Вопрос про SMS об отклике, на который кандидат отвечает в «Настроить», — не она. */
export const isMarketing = (field: AtsField): boolean =>
  field.required && !field.saved && !field.waitsFor && categoryOf(field) === 'marketing';

export interface BeyondForm {
  readonly code: string;
  readonly key?: string;
}

const isUnsupported = (field: AtsField): boolean =>
  field.required &&
  (field.kind === 'password' ||
    (field.kind === 'file' && !isResumeFile(field) && !isCoverLetterFile(field)));

const totalOptions = (fields: readonly AtsField[]): number =>
  askedFields(fields).reduce((sum, field) => sum + optionsOf(field).length, 0);

const hasNoOptions = (field: AtsField): boolean =>
  ['select', 'radio', 'checkbox_group'].includes(field.kind) && optionsOf(field).length === 0;

const hasLongOption = (field: AtsField): boolean =>
  optionsOf(field).some((option) => tidy(option.label).length > OPTION_MAX);

/** Первый вопрос, из-за которого анкета не собирается, и почему. */
function askedBeyond(asked: readonly AtsField[]): BeyondForm | null {
  const ids = asked.map(questionIdOf);
  const rules: readonly (readonly [string, (field: AtsField, at: number) => boolean])[] = [
    ['duplicate', (_, at) => ids.indexOf(ids[at]!) !== at],
    ['no_options', hasNoOptions],
    ['no_label', (field) => !tidy(field.label)],
    ['long_option', hasLongOption],
    ['too_many_options', (field) => optionsOf(field).length > OPTIONS_MAX],
  ];
  for (const [code, isBroken] of rules) {
    const field = asked.find(isBroken);
    if (field) return { code, key: field.key };
  }
  return null;
}

/** Почему форму из приложения не отправить: нечем ответить или вопросы не помещаются. */
export function beyondForm(fields: readonly AtsField[]): BeyondForm | null {
  const asked = askedFields(fields);
  if (asked.length === 0) return { code: 'no_questions' };
  if (asked.length > QUESTIONNAIRE_MAX_QUESTIONS) return { code: 'too_many_questions' };
  const broken = askedBeyond(asked);
  if (broken) return broken;
  if (totalOptions(fields) > OPTIONS_TOTAL_MAX) return { code: 'too_many_options' };
  const marketing = fields.find(isMarketing);
  if (marketing) return { code: 'marketing', key: marketing.key };
  const unsupported = fields.find(isUnsupported);
  return unsupported ? { code: 'unsupported_field', key: unsupported.key } : null;
}

export const isBeyondForm = (fields: readonly AtsField[]): boolean => beyondForm(fields) !== null;

/**
 * Список стран или штатов, не помещающийся в анкету, спрашивается строкой: значение
 * приложение набирает в самом списке формы.
 */
export function fitOptions(
  page: readonly AtsField[],
  passed: readonly AtsField[],
): readonly AtsField[] {
  const long = page
    .filter((field) => field.kind === 'combobox' && field.options.length > 0)
    .sort((a, b) => b.options.length - a.options.length)[0];
  if (!long) return page;
  const isOver =
    long.options.length > OPTIONS_MAX || totalOptions([...passed, ...page]) > OPTIONS_TOTAL_MAX;
  if (!isOver) return page;
  const next = page.map((field) => (field === long ? { ...field, options: [] } : field));
  return fitOptions(next, passed);
}

function fieldValue(field: AtsField, text: string): string {
  if (field.kind === 'checkbox') return choiceValues(text).includes(YES) ? 'true' : 'false';
  const options = optionsOf(field);
  const valueOf = (answer: string) =>
    options.find((option) => tidy(option.label) === answer)?.value ?? answer;
  if (isNumeric(field)) {
    const value = acceptedNumber(text, field.limits);
    return value === null ? text.slice(0, ANSWER_MAX) : String(value);
  }
  if (isChecks(field)) return choiceValues(text).map(valueOf).join('\n');
  if (options.length > 0) return valueOf(text);
  const day = field.kind === 'date' ? /^(\d{2})\.(\d{2})\.(\d{4})$/u.exec(text) : null;
  return day ? `${day[3]}-${day[2]}-${day[1]}` : text.slice(0, ANSWER_MAX);
}

/** Ответы кандидата по ключам полей формы; пустых нет. */
export function fieldAnswers(
  fields: readonly AtsField[],
  draft: AnswerDraft,
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    askedFields(fields).flatMap((field) => {
      const text = answerOf(draft, questionIdOf(field)).trim();
      return text ? [[field.key, fieldValue(field, text)]] : [];
    }),
  );
}

/** Ответ, которого среди вариантов списка нет: его нужно выбрать заново. */
export function isOffList(field: AtsField, text: string): boolean {
  const labels = optionsOf(field).map((option) => tidy(option.label));
  if (labels.length === 0 || field.kind === 'checkbox') return false;
  const picked = isChecks(field) ? choiceValues(text) : [text.trim()];
  return picked.some((item) => Boolean(item) && !labels.includes(item));
}

/** Вопросы, которые ещё ждут кандидата. */
export function openFields(fields: readonly AtsField[], draft: AnswerDraft): readonly AtsField[] {
  return askedFields(fields).filter((field) => {
    const text = answerOf(draft, questionIdOf(field)).trim();
    const numeric = isNumeric(field);
    const bad = isBadNumber({ numeric, limits: field.limits ?? undefined }, text);
    return (field.required && !text) || isOffList(field, text) || bad;
  });
}

export const missingAnswers = (fields: readonly AtsField[], draft: AnswerDraft): number =>
  openFields(fields, draft).length;
