import type { AtsEntry, AtsField, AtsFile, AtsOption } from './atsFormTypes';
import { identityOf, type IdentityFacts } from './atsIdentity';
import { isOwnProcessingLabel } from './atsOwnConsent';

/**
 * B787: что приложение ставит в поле формы само, а что спрашивает у кандидата.
 * Узнавание — только по фиксированным шаблонам подписи; поле, которое шаблон не узнал,
 * приложение не заполняет догадкой.
 */
export interface CandidateFacts extends IdentityFacts {
  readonly resume?: AtsFile;
  readonly coverLetter?: string;
  /** То же письмо файлом: у многих форм для него поле-файл. */
  readonly letterFile?: AtsFile;
  /** Ответы кандидата по ключу поля: то, что он ввёл или подтвердил на экране «Анкета». */
  readonly answers: Readonly<Record<string, string>>;
}

export type AtsQuestionReason =
  /** Обязательное поле без ответа. */
  | 'no_answer'
  /** Право на работу, виза, судимость, достоверность и подобное: только словами кандидата. */
  | 'fact_needed'
  /** Обязательная галочка, которую шаблоны не узнали. */
  | 'unknown_checkbox'
  /** Работодатель требует согласие на рассылку или хранение: приложение его не ставит. */
  | 'optional_consent_required'
  /** Согласие на обработку данных без принятого поручения. */
  | 'consent_needs_mandate'
  | 'demographic';

export interface AtsQuestion {
  readonly key: string;
  readonly label: string;
  readonly kind: AtsField['kind'];
  readonly options: readonly AtsOption[];
  readonly required: boolean;
  readonly reason: AtsQuestionReason;
}

/** Запись журнала о поставленном согласии: какой текст, чья политика, где и когда. */
export interface AtsConsentRecord {
  readonly key: string;
  readonly text: string;
  readonly link: string | null;
  readonly host: string;
  readonly at: string;
}

export interface AtsPlan {
  readonly entries: readonly AtsEntry[];
  readonly questions: readonly AtsQuestion[];
  readonly consents: readonly AtsConsentRecord[];
}

export interface PlanContext {
  readonly host: string;
  readonly mandateAccepted: boolean;
  readonly now: Date;
  /**
   * B922: форма уходит без нажатия кандидата. Из согласий ставится только обязательная галочка об
   * обработке данных для этого отклика; за кандидата не отвечаем и отказом.
   */
  readonly automatic?: boolean;
  /** B1012: письмо автоотклика одобрил сам кандидат. */
  readonly isLetterFactual?: boolean;
}

export type Category =
  | 'marketing'
  /** Обработка данных вместе с рассылкой или резервом: решает кандидат. */
  | 'composite'
  | 'processing'
  | 'fact'
  | 'demographic'
  | 'other';

const MARKETING =
  /marketing|newsletter|communications?\b|\bupdates\b|contact me\b|promotional|job alerts?|talent (community|pool|network)|future (opportunit|opening|position|role|vacanc)|other (roles|positions|opportunit)|retain|keep (my|your) (data|application|details|information|profile)|рассылк|реклам|новост|будущ\S* ваканс|кадров\S* резерв|хран(ить|ение)/i;
const PROCESSING =
  /privacy (policy|notice|statement)|personal (data|information)|data protection|gdpr|processing of (my|your)|персональн\S* данн|политик\S* конфиденциальности/i;
/** Своё согласие на обработку, а не только слова о данных в просьбе о рассылке или хранении. */
const OWN_PROCESSING =
  /privacy (policy|notice|statement)|data protection|gdpr|processing of (my|your)|обработк|политик\S* конфиденциальности/i;
/** Обязательная галочка только об обработке данных для отклика или, по поручению v1.3, о политике. */
export const isOwnProcessing = (field: AtsField): boolean =>
  field.kind === 'checkbox' &&
  field.required &&
  categoryOf(field) === 'processing' &&
  (isOwnProcessingLabel(field.label) ||
    field.isPolicyMandated === true ||
    field.namesEmployer === true);

/** Варианты без своих условий: всё, на что соглашаются, стоит в подписи вопроса. */
const PLAIN_NO = /^(?:no|нет)$/iu;
const PLAIN_YES =
  /^(?:yes|i agree|i accept|i consent|i certify|i confirm|i acknowledge|agree|accept|да|согласен|согласна|принимаю|подтверждаю)$/iu;

/** B1012: чем подтверждается поручённая галочка; `null` — поле не из поручения или решает кандидат. */
export function mandatedValue(field: AtsField): string | null {
  const { mandated, saved, kind } = field;
  if (!field.required || (!mandated && !saved)) return null;
  const isNo = !mandated && saved === 'no';
  if (kind === 'checkbox') return isNo ? null : 'true';
  const pattern = isNo ? PLAIN_NO : PLAIN_YES;
  const fitting = field.options.filter((option) => pattern.test(option.label.trim()));
  const isChoice = MANDATED_CHOICES.has(kind) || (Boolean(saved) && kind === 'combobox');
  return isChoice && fitting.length === 1 ? fitting[0]!.label : null;
}

/** Рассылку, резерв и хранение отмечают; поле, куда пишут текст, — обычный вопрос. */
const CHOICES: ReadonlySet<AtsField['kind']> = new Set([
  'checkbox',
  'checkbox_group',
  'radio',
  'select',
  'combobox',
]);
const MANDATED_CHOICES: ReadonlySet<AtsField['kind']> = new Set(['radio', 'select']);
const FACT =
  /authori[sz]ed to work|right to work|work (permit|authori[sz]ation)|sponsor|visa|convict|criminal|felony|relative|related to|non-?compete|non-?disclosure|\bnda\b|certify|true and (accurate|complete|correct)|previously (worked|employed|applied)|право на работу|разрешени\S* на работу|судим|достоверн|родствен/i;
const DEMOGRAPHIC =
  /gender|ethnic|\brace\b|veteran|disabilit|sexual orientation|pronoun|hispanic|latino|\bпол\b|инвалидн|национальност/i;
const DECLINE =
  /prefer not|decline|don'?t wish|do not wish|not to (say|answer|disclose)|не хочу|предпочитаю не/i;

export function categoryOf({ label, kind }: Pick<AtsField, 'label' | 'kind'>): Category {
  if (CHOICES.has(kind) && MARKETING.test(label)) {
    return OWN_PROCESSING.test(label) ? 'composite' : 'marketing';
  }
  if (FACT.test(label)) return 'fact';
  if (DEMOGRAPHIC.test(label)) return 'demographic';
  return PROCESSING.test(label) ? 'processing' : 'other';
}

function question(field: AtsField, reason: AtsQuestionReason): AtsQuestion {
  const { key, label, kind, options, required } = field;
  return { key, label, kind, options, required, reason };
}

type Step =
  | { readonly entry: AtsEntry; readonly consent?: boolean }
  | { readonly ask: AtsQuestionReason }
  | null;

const RESUME_FILE =
  /resume|résumé|\bcv\b|curriculum|currículum|currículo|резюме|lebenslauf|życiorys|meritförteckning/i;
const COVER_LETTER =
  /cover letter|сопроводительн|anschreiben|motivationsschreiben|lettre de motivation|carta de (presentación|motivación|apresentação)|lettera di presentazione|motivatiebrief|list motywacyjny|personligt brev/i;

export const isResumeFile = (field: AtsField): boolean =>
  field.kind === 'file' && RESUME_FILE.test(field.label);

/** Поле письма, известное по имени в разметке: подпись у него своя на каждом языке. */
const LETTER_KEYS: ReadonlySet<string> = new Set([
  'id:hiring-manager-message-input', // SmartRecruiters
  'id:candidate_job_applications_attributes_0_cover_letter', // Teamtailor
  'id:cover_letter', // Greenhouse, Workable
  'name:cCoverLetter', // Breezy
  'name:candidate.coverLetterFile', // Recruitee
  'name:coverLetterFileId', // BambooHR
  'id:jobPostingApplication_files_coverLetter', // Dayforce
  'id:btn-coverLetter', // Paylocity
]);

export const isCoverLetter = (field: AtsField): boolean =>
  (field.kind === 'textarea' || field.kind === 'text') &&
  (LETTER_KEYS.has(field.key) || COVER_LETTER.test(field.label));

export const isCoverLetterFile = (field: AtsField): boolean =>
  field.kind === 'file' &&
  !isResumeFile(field) &&
  (LETTER_KEYS.has(field.key) || COVER_LETTER.test(field.label));

/** В форме есть куда поставить письмо. */
export const takesLetter = (fields: readonly AtsField[]): boolean =>
  fields.some((field) => isCoverLetter(field) || isCoverLetterFile(field));

/** Поле принимает PDF; пустой `accept` принимает всё. */
export function acceptsPdf({ accept }: AtsField): boolean {
  const tokens = (accept ?? '')
    .toLowerCase()
    .split(',')
    .flatMap((token) => token.trim() || []);
  return tokens.length === 0 || tokens.some((token) => PDF_TOKENS.has(token));
}
const PDF_TOKENS: ReadonlySet<string> = new Set([
  '.pdf',
  'pdf',
  'application/pdf',
  'application/*',
  '*/*',
]);

/** Сам отказ отвечать на анкету о поле, национальности и подобном. */
export const declines = (field: AtsField): boolean =>
  field.options.some((option) => DECLINE.test(option.label));

function fileStep(field: AtsField, fields: readonly AtsField[], facts: CandidateFacts): Step {
  if (isResumeFile(field) && facts.resume) {
    return { entry: { key: field.key, value: '', file: facts.resume } };
  }
  // Письмо, которое уже встаёт текстом, файлом не повторяется.
  const isWanted = field.required || !fields.some(isCoverLetter);
  if (isCoverLetterFile(field) && isWanted && facts.letterFile) {
    return { entry: { key: field.key, value: '', file: facts.letterFile } };
  }
  return field.required ? { ask: 'no_answer' } : null;
}

function checkboxStep(field: AtsField, category: Category, context: PlanContext): Step {
  if (category === 'marketing' || category === 'composite') {
    return field.required ? { ask: 'optional_consent_required' } : null;
  }
  if (category === 'processing') {
    if (!field.required) return null;
    if (!context.mandateAccepted) return { ask: 'consent_needs_mandate' };
    if (!isOwnProcessing(field)) return { ask: 'optional_consent_required' };
    return { entry: { key: field.key, value: 'true' }, consent: true };
  }
  if (category === 'fact') return { ask: 'fact_needed' };
  return field.required ? { ask: 'unknown_checkbox' } : null;
}

const AFFIRMATIVE =
  /^(true|yes\b|i (agree|accept|consent|acknowledge)|i give (my )?consent|agree|accept|да(?!\S)|(я )?(даю согласие|соглас|принима|подтвержда))/i;

/**
 * Ответ кандидата. Согласие на обработку и по ответу ставится только обязательной галочкой или
 * «да» в списке, только при поручении и всегда с записью в журнал.
 */
function answerStep(field: AtsField, answer: string, context: PlanContext): Step {
  const entry = { key: field.key, value: answer };
  // У вопроса с несколькими галочками ответ — варианты через перевод строки.
  const picked = field.kind === 'checkbox_group' ? answer.split('\n').filter(Boolean) : [answer];
  const chosen = picked.map(
    (value) => field.options.find((option) => option.value === value)?.label ?? value,
  );
  if (![field.label, ...chosen].some((text) => PROCESSING.test(text))) return { entry };
  const agrees = chosen.some((text) => AFFIRMATIVE.test(text.trim()));
  if (field.kind === 'checkbox') {
    const declined = field.required ? ({ ask: 'no_answer' } as const) : null;
    if (!agrees) return declined;
    // Необязательную обработку не ставят; составную необязательную отметил сам кандидат.
    if (!field.required && categoryOf(field) !== 'composite') return null;
  }
  if (!agrees) return { entry };
  if (context.automatic) return { ask: 'optional_consent_required' };
  return context.mandateAccepted ? { entry, consent: true } : { ask: 'consent_needs_mandate' };
}

/** Вариант списка, которым даётся согласие на обработку; `null` — на вопрос отвечает кандидат. */
export function consentOption(field: AtsField): string | null {
  if (!field.required || categoryOf(field) !== 'processing') return null;
  if (!isOwnProcessingLabel(field.label)) return null;
  const yes = field.options.filter((option) => AFFIRMATIVE.test(option.label.trim()));
  if (yes.length !== 1) return null;
  const label = yes[0]!.label;
  return PLAIN_YES.test(label.trim()) || isOwnProcessingLabel(label) ? label : null;
}

/** Передача данных другим и чужие предложения: за кандидата не соглашаемся и заранее выбранным «Да». */
const SHARING =
  /third part|\b(?:your|our|its) partners?\b|affiliate|\bshar(?:e|ing) (?:my|your|it|this|personal)\b|третьи(?:м|х) лиц|партн[её]р|передач\S* (?:\S+ )?(?:персональн|данн)|информационн\S* (?:сообщени|материал)|предложени\S* (?:от|о) /i;
/** Только явный отказ: «Нет возражений» и «No problem» — согласие, незнакомый вариант решает кандидат. */
const REFUSAL =
  /^(?:no|none|no,? (?:thanks|thank you)|(?:no,? )?(?:i )?(?:do not|don'?t) (?:agree|consent|accept|contact|share|send|subscribe)(?!\p{L}).*|(?:i )?prefer not to(?!\p{L}).*|opt out|нет|нет,? спасибо|(?:нет,? )?(?:я )?не (?:согласен|согласна|даю согласи[ея]|хочу получать|получать|присылать|отправлять|передавать)(?!\p{L}).*)$/iu;
const LISTS: ReadonlySet<AtsField['kind']> = new Set(['radio', 'select', 'combobox']);

/**
 * Согласие, которое страница выбрала в списке заранее: значение, которым оно снимается. `undefined` —
 * снимать нечего, `null` — нейтрального варианта нет и решает кандидат.
 */
export function clearedChoice(field: AtsField, held: string): string | null | undefined {
  if (!held || !LISTS.has(field.kind)) return undefined;
  const chosen = field.options.find(({ value, label }) => value === held || label === held);
  const label = `${field.label} ${chosen?.label ?? held}`;
  const category = categoryOf({ label, kind: field.kind });
  const isConsent = ['marketing', 'composite', 'processing'].includes(category);
  if (!isConsent && !SHARING.test(label)) return undefined;
  const isNeutral = (text: string) => REFUSAL.test(text.trim());
  if (isNeutral(chosen?.label ?? held) || chosen?.value === '') return undefined;
  const empty = field.kind === 'select' && field.options.some(({ value }) => value === '');
  if (empty) return '';
  return field.options.find((option) => isNeutral(option.label))?.value ?? null;
}

function demographicStep(field: AtsField, context: PlanContext): Step {
  const decline = !context.automatic && field.options.find((option) => DECLINE.test(option.label));
  if (decline) return { entry: { key: field.key, value: decline.label } };
  return field.required ? { ask: 'demographic' } : null;
}

/** Согласие списком: под поручением ставится без отдельного вопроса. */
function processingStep(field: AtsField, context: PlanContext): Step {
  if (!context.mandateAccepted) return { ask: 'consent_needs_mandate' };
  if (context.automatic) return field.required ? { ask: 'optional_consent_required' } : null;
  const value = consentOption(field);
  return value ? { entry: { key: field.key, value }, consent: true } : { ask: 'no_answer' };
}

function stepFor(
  field: AtsField,
  fields: readonly AtsField[],
  facts: CandidateFacts,
  context: PlanContext,
): Step {
  const answer = facts.answers[field.key];
  // Ответ в этой анкете новее сохранённого в «Настроить».
  const isAnswered = Boolean(answer) && field.saved !== undefined && !field.mandated;
  const category = categoryOf(field);
  if (field.kind === 'file') return fileStep(field, fields, facts);
  if (field.kind === 'password') return null;
  const mandated =
    context.mandateAccepted && !isAnswered
      ? field.signs
        ? facts.fullName?.trim()
        : mandatedValue(field)
      : null;
  if (mandated) {
    // Письмо автоотклика кандидат мог не читать: без его одобрения за верность отвечает он сам.
    if (context.automatic && field.isBesideLetter && !context.isLetterFactual)
      return { ask: 'fact_needed' };
    return {
      entry: { key: field.key, value: mandated },
      consent: Boolean(field.mandated || field.signs) || field.saved === 'yes',
    };
  }
  // Ответ самого кандидата сильнее любого шаблона, кроме рассылок и хранения.
  if (answer !== undefined && answer !== '' && category !== 'marketing') {
    return answerStep(field, answer, context);
  }
  if (field.kind === 'checkbox') return checkboxStep(field, category, context);
  if (category === 'marketing' || category === 'composite') {
    return field.required ? { ask: 'optional_consent_required' } : null;
  }
  if (category === 'fact') return { ask: 'fact_needed' };
  if (category === 'demographic') return demographicStep(field, context);
  if (category === 'processing') return processingStep(field, context);
  const known = identityOf(field, fields, facts);
  if (known) return { entry: { key: field.key, value: known } };
  if (COVER_LETTER.test(field.label) && facts.coverLetter) {
    return { entry: { key: field.key, value: facts.coverLetter } };
  }
  return field.required ? { ask: 'no_answer' } : null;
}

/** План заполнения: что ставится само, что спросить и какие согласия записать в журнал. */
export function planForm(
  fields: readonly AtsField[],
  facts: CandidateFacts,
  context: PlanContext,
): AtsPlan {
  const steps = fields.map((field) => ({ field, step: stepFor(field, fields, facts, context) }));
  const entries = steps.flatMap(({ step }) => (step && 'entry' in step ? [step.entry] : []));
  const questions = steps.flatMap(({ field, step }) =>
    step && 'ask' in step ? [question(field, step.ask)] : [],
  );
  const consents = steps.flatMap(({ field, step }) =>
    step && 'entry' in step && step.consent
      ? [
          {
            key: field.key,
            text: field.label,
            link: field.link,
            host: context.host,
            at: context.now.toISOString(),
          },
        ]
      : [],
  );
  return { entries, questions, consents };
}

const CONSENT_REASONS: ReadonlySet<AtsQuestionReason> = new Set([
  'optional_consent_required',
  'consent_needs_mandate',
  'unknown_checkbox',
]);

/** Форма требует согласия, которое даёт только сам кандидат. */
export const needsConsent = ({ questions }: Pick<AtsPlan, 'questions'>): boolean =>
  questions.some(({ required, reason }) => required && CONSENT_REASONS.has(reason));
