import type { ManualApplyReason } from '../../../../../shared/manualApply';
import type { AnswerDraft } from '../model/formModel';
import type { AtsConsentJournal } from './atsConsentJournal';
import type * as desktop from './atsDesktop';
import {
  clearedChoice,
  isCoverLetter,
  isCoverLetterFile,
  isResumeFile,
  needsConsent,
  acceptsPdf,
  planForm,
  takesLetter,
  type AtsConsentRecord,
  type AtsPlan,
  type CandidateFacts,
} from './atsFieldPlan';
import type { AtsEntry, AtsField, AtsFile, AtsFormReport, AtsReceipt } from './atsFormTypes';
import type { IdentityFacts } from './atsIdentity';
import { acceptedNumber } from '../../../../../shared/questionnaireNumber';
import {
  askedFields,
  fieldAnswers,
  beyondForm,
  fitOptions,
  isBeyondForm,
  isMarketing,
  isNumeric,
  missingAnswers,
  openFields,
} from './atsQuestions';
import { savedAnswer, savedAnswerKeys } from './atsAnswerRules';
import type { FormAnswerKey, FormAnswers } from '../../../../../shared/formAnswers';
import { NO_SCOPE, type MandateScope } from './atsMandate';
import {
  isBareTermsLabel,
  leadsToOtherDuty,
  linksToRules,
  otherDuties,
  mandatedLabel,
  signsTruth,
} from './atsMandatedLabel';
import { isEmployerTemplate, isOwnPolicyLabel, namesEmployer } from './atsOwnConsent';
import { contactDraft } from './atsContactDraft';
import { withKnownOptions } from './atsKnownOptions';
import { noteBeyond, noteManual, notePage } from './atsManualNote';
import { recordConsents, sendAtsForm, settle, type AtsConsentContext } from './atsSend';

/** B787: форма работодателя целиком — от чтения до одного нажатия. Экрана здесь нет. */
export type AtsDesktop = typeof desktop;

/** Открытая форма: поля всех её страниц и то, что стоит на текущей. */
export interface AtsForm {
  /** Какой площадки форма — по странице, а не по имени хоста. */
  readonly adapter: string;
  readonly host: string;
  /** Поля текущей страницы. */
  readonly page: readonly AtsField[];
  /** Поля уже пройденных страниц: их ответы остаются в «Анкете». */
  readonly passed: readonly AtsField[];
  readonly step: 'next' | 'submit';
  /** Согласия, поставленные на текущей странице и ещё не записанные. */
  readonly consents: readonly AtsConsentRecord[];
  /** Какие галочки называет принятое поручение. */
  readonly scope?: MandateScope;
  /** B1012: ответы кандидата из «Настроить». */
  readonly answers?: FormAnswers;
  /** Кандидат знает, что поля для письма в форме нет. */
  readonly isLetterless?: true;
  /** Письмо вошло в заполнение хотя бы одной страницы. */
  readonly isLetterPlaced?: true;
  /** Номера согласий пройденных страниц: они записаны до «Далее». */
  readonly recorded: readonly string[];
  /** Согласия, уже лежащие в журнале: поле, оставшееся после «Далее», второй раз не пишется. */
  readonly consented?: readonly string[];
}

export const allFields = (form: AtsForm): readonly AtsField[] => [...form.passed, ...form.page];

export interface AtsManual {
  readonly kind: 'manual';
  readonly reason: ManualApplyReason;
  readonly host: string;
  /** Форма требует согласия, которое даёт только сам кандидат. */
  readonly consent?: true;
  /** Вакансия закрыта: отправлять некуда ни приложению, ни кандидату. */
  readonly closed?: true;
}

/** Что форма не взяла; `button` — кнопка отправки не нашлась или не нажимается. */
/** `letter` — письмо не встало в поле, `letter_refused` — сайт отклонил его после нажатия. */
export type AtsObstacle = 'resume' | 'letter' | 'letter_refused' | 'button';

export type AtsRunResult =
  | { readonly kind: 'sent'; readonly receipt: AtsReceipt }
  /** Нажатие было, подтверждения нет: второго нажатия не будет. */
  | { readonly kind: 'unconfirmed'; readonly host: string }
  /** Окно формы ждёт кандидата: код из письма или проверка на сайте. */
  | { readonly kind: 'code'; readonly host: string }
  /** `unpressed` — форма заполнена, кнопку приложение не нажимало. */
  | { readonly kind: 'captcha'; readonly host: string; readonly unpressed?: true }
  /** Появились вопросы, на которые отвечает кандидат. */
  | {
      readonly kind: 'ask';
      readonly form: AtsForm;
      /** Поля, ответ на которые форма не взяла. */
      readonly rejected?: readonly string[];
      /** Не хватает только ответов из «Настроить». */
      readonly waitsForAnswers?: true;
    }
  /** Все страницы пройдены, поля для письма нет: без письма отклик уходит новым нажатием. */
  | { readonly kind: 'no_letter'; readonly form: AtsForm }
  /** Форма отказала своим полям: ничего не ушло. */
  | { readonly kind: 'refused'; readonly host: string }
  /** До нажатия не дошло: можно повторить. */
  | { readonly kind: 'failed'; readonly rejected?: AtsObstacle }
  | AtsManual;

const READ_REASONS: Readonly<Record<Exclude<AtsFormReport['state'], 'ready'>, ManualApplyReason>> =
  {
    account_required: 'account_required',
    captcha: 'captcha',
    form_missing: 'other',
    vacancy_closed: 'other',
    off_target: 'other',
    unreadable: 'other',
  };

const manual = (reason: ManualApplyReason, host: string): AtsManual => ({
  kind: 'manual',
  reason,
  host,
});

/** Приложение само отступило: причина и имя поля идут в журнал. */
function gaveUp(code: string, host: string, key?: string): AtsManual {
  noteManual(code, key);
  return manual('other', host);
}

/** B1012: что поручено подтвердить этой обязательной галочкой. */
function mandateOf(
  field: AtsField,
  hasLetter: boolean,
  host: string,
  employer: string,
): Pick<AtsField, 'mandated' | 'isBesideLetter' | 'signs'> {
  if (!field.required) return {};
  if (field.kind === 'text' && !field.unread && signsTruth(field.label))
    return { signs: true, ...(hasLetter ? { isBesideLetter: true } : {}) };
  // Вокруг радио, списка и «да/нет» текст страницы не читается: такое согласие остаётся кандидату.
  if (field.kind !== 'checkbox' || field.unread || leadsToOtherDuty(field)) return {};
  if (isEmployerTemplate(field.label, employer)) return { mandated: 'processing' };
  const isLinkedTerms =
    !field.manyLinks && isBareTermsLabel(field.label) && linksToRules(field.link, host, employer);
  const mandated = isLinkedTerms ? 'terms' : mandatedLabel(field.label);
  if (!mandated) return {};
  return { mandated, ...(mandated === 'truth' && hasLetter ? { isBesideLetter: true } : {}) };
}

/** Каким обязательством из адреса ссылки ведает сохранённый ответ. */
const DUTY_OF_ANSWER: Partial<Record<FormAnswerKey, string>> = {
  arbitration: 'arbitrat',
  background: 'background',
};

/** B1012: вопрос, на который кандидат отвечает один раз в «Настроить». */
function savedOf(
  field: AtsField,
  answers: FormAnswers,
  scope: MandateScope,
): Pick<AtsField, 'saved' | 'waitsFor'> {
  const { label, required } = field;
  if (field.unread) return {};
  // Ссылка у галочки или вопроса может обязывать к тому, о чём сохранённый ответ не спрашивал.
  const keys = savedAnswerKeys(label, scope) ?? [];
  const isCovered = (duty: string) =>
    keys.some((key) => duty.toLowerCase().startsWith(DUTY_OF_ANSWER[key] ?? ' '));
  if (!otherDuties(field).every(isCovered)) return {};
  const answer = required ? savedAnswer(label, answers, scope) : null;
  if (!answer) return {};
  return typeof answer === 'string' ? { saved: answer } : { waitsFor: answer.missing };
}

/** Обязательное поле без подписи остальные вопросы не прячет; его устройство — в журнал. */
function notingNameless(form: AtsForm, page: readonly AtsField[]): AtsForm {
  const nameless = page.find((field) => field.required && !field.label.trim());
  if (nameless) noteBeyond(page, 'no_label', nameless.key);
  return form;
}

/** Прочитанная страница: форма — или почему её отправляет кандидат сам. */
export function formOf(
  report: AtsFormReport,
  fallbackHost: string,
  employer: string,
  before?: AtsForm,
  scope = before?.scope ?? NO_SCOPE,
  answers: FormAnswers = before?.answers ?? {},
): AtsForm | AtsManual {
  const host = report.host || fallbackHost;
  if (report.state === 'vacancy_closed') return { ...manual('other', host), closed: true };
  const isLater = Boolean(before?.passed.length);
  if (report.state !== 'ready') {
    if (isLater) notePage(report.form?.fields ?? [], report.form);
    noteManual(`read_${report.state}`);
    return manual(READ_REASONS[report.state], host);
  }
  // Что попросят следующие страницы, ещё не видно: письмо может оказаться там.
  const hasLetter =
    report.form.step === 'next' ||
    takesLetter([...(before?.passed ?? []), ...(report.form.fields ?? [])]);
  const page = (report.form.fields ?? []).map((field) => ({
    ...field,
    ...(namesEmployer(field.label, employer) ? { namesEmployer: true as const } : {}),
    ...(scope.policy && !field.unread && isOwnPolicyLabel(field.label)
      ? { isPolicyMandated: true as const }
      : {}),
    ...(scope.terms ? mandateOf(field, hasLetter, host, employer) : {}),
    ...savedOf(field, answers, scope),
  }));
  const form: AtsForm = {
    adapter: report.adapter,
    host,
    page,
    // Поле, оставшееся на странице после «Далее», — то же поле, а не второе такое.
    passed: (before?.passed ?? []).filter((old) => !page.some(({ key }) => key === old.key)),
    step: report.form.step ?? 'submit',
    consents: before?.consents ?? [],
    ...(scope.policy ? { scope } : {}),
    ...(scope.terms ? { answers } : {}),
    ...(before?.isLetterless ? { isLetterless: true as const } : {}),
    ...(before?.isLetterPlaced ? { isLetterPlaced: true as const } : {}),
    recorded: before?.recorded ?? [],
    ...(before?.consented ? { consented: before.consented } : {}),
  };
  const fitted = { ...form, page: fitOptions(page, form.passed) };
  const beyond = beyondForm(allFields(fitted));
  if (!beyond) return notingNameless(fitted, page);
  if (isLater) notePage(page, report.form);
  noteBeyond(page, beyond.code, beyond.key);
  const asksConsent = page.some(isMarketing);
  return { ...manual('other', host), ...(asksConsent ? { consent: true as const } : {}) };
}

const REFUSED_ADDRESS = /^ats_(?:unsupported|address_invalid|board_unknown)/u;

const codeOf = (reason: unknown): string =>
  reason instanceof Error ? reason.message : String(reason ?? '');

/** Адрес приложению не подошёл: форма этой вакансии ему неизвестна. */
export const isUnknownForm = (reason: unknown): boolean => REFUSED_ADDRESS.test(codeOf(reason));

/** B979: страница сайта не открылась; о самой вакансии это ничего не говорит. */
export const isSiteUnopened = (reason: unknown): boolean => codeOf(reason) === 'page_not_loaded';

/** Страница ушла с формы этой вакансии. */
export const isOffTarget = (reason: unknown): boolean => codeOf(reason).startsWith('off_target');

export interface AtsRunInput {
  readonly vacancyId: string;
  readonly applicationId: string;
  readonly employer: string;
  readonly letter: string;
  readonly facts: IdentityFacts;
  readonly resume: AtsFile | null;
  /** Письмо файлом; `null` — форме он не нужен. */
  readonly letterFile?: AtsFile | null;
  readonly draft: AnswerDraft;
  /** B922: отклик по правилам кандидата, без его нажатия. */
  readonly automatic?: true;
  readonly isLetterFactual?: true;
  readonly now: () => Date;
}

export interface AtsRunDeps {
  readonly desktop: AtsDesktop;
  readonly journal: AtsConsentJournal;
  readonly newId: () => string;
}

/** Команда кандидата, по которой уходит отклик. */
export const SEND_COMMAND = 'Отправить отклик';
/** Отклик без нажатия: так он записан и в журнале согласий. */
export const AUTO_SEND_COMMAND = 'Автоотклик по правилам кандидата';
const MAX_PAGES = 8;

function candidateFacts(input: AtsRunInput, fields: readonly AtsField[]): CandidateFacts {
  return {
    ...input.facts,
    ...(input.resume ? { resume: input.resume } : {}),
    coverLetter: input.letter,
    ...(input.letterFile ? { letterFile: input.letterFile } : {}),
    answers: fieldAnswers(fields, input.draft),
  };
}

/** Значения с экрана: стёртое кандидатом из профиля снова не подставляется. */
function shownFacts(facts: CandidateFacts): CandidateFacts {
  const { resume, coverLetter, letterFile, answers } = facts;
  return {
    ...(resume ? { resume } : {}),
    ...(letterFile ? { letterFile } : {}),
    coverLetter,
    answers,
  };
}

interface Filled {
  readonly values: Readonly<Record<string, string>>;
  /** Поля, которые форма не взяла. */
  readonly failed: readonly AtsField[];
}

/** Форма держит ровно то число, которое ей дали. */
const sameNumber = (given: string, held: string | undefined): boolean =>
  Boolean(held) && acceptedNumber(given) !== null && acceptedNumber(given) === Number(held);

const wrote = (
  entry: AtsEntry,
  field: AtsField | undefined,
  results: Readonly<Record<string, string>>,
  values: Readonly<Record<string, string>>,
): boolean =>
  // Прошлую работу сайт записал сам и показывает карточкой: поля под неё нет.
  results[entry.key] === 'on_card' ||
  (results[entry.key] === 'set' &&
    (!(entry.value || entry.file) ||
      (field && isNumeric(field)
        ? sameNumber(entry.value, values[entry.key])
        : Boolean(values[entry.key]))));

interface PageTicks {
  /** Чем снимаются согласия, которые страница поставила сама: кандидат их не подтверждал. */
  readonly entries: readonly AtsEntry[];
  /** Снять нечем: форму видит кандидат. */
  readonly isStuck: boolean;
}

function tickedByPage(
  fields: readonly AtsField[],
  entries: readonly AtsEntry[],
  values: Readonly<Record<string, string>>,
): PageTicks {
  const ours = new Set(entries.map((entry) => entry.key));
  const cleared = fields.flatMap((field) => {
    const { key, kind } = field;
    const held = values[key];
    if (ours.has(key) || !held) return [];
    if (kind === 'checkbox') return held === 'true' ? [{ key, value: 'false' }] : [];
    if (kind === 'checkbox_group') return [{ key, value: '' }];
    const value = clearedChoice(field, held);
    return value === undefined ? [] : [{ key, value }];
  });
  return {
    entries: cleared.flatMap(({ key, value }) => (value === null ? [] : [{ key, value }])),
    isStuck: cleared.some(({ value }) => value === null),
  };
}

async function fill(
  input: AtsRunInput,
  deps: AtsRunDeps,
  page: readonly AtsField[],
  entries: readonly AtsEntry[],
): Promise<Filled | 'page_ticked' | null> {
  const first = await deps.desktop.fillAtsForm(input.vacancyId, entries);
  if (!first) return null;
  const missed = (values: Filled['values']): readonly AtsField[] => {
    const fieldOf = (entry: AtsEntry) => page.find((field) => field.key === entry.key);
    const failed = entries.filter((entry) => !wrote(entry, fieldOf(entry), first.results, values));
    return page.filter((field) => failed.some((entry) => entry.key === field.key));
  };
  const ticked = tickedByPage(page, entries, first.values);
  if (ticked.isStuck) return 'page_ticked';
  if (ticked.entries.length === 0) return { values: first.values, failed: missed(first.values) };
  const second = await deps.desktop.fillAtsForm(input.vacancyId, ticked.entries);
  if (!second) return null;
  const left = tickedByPage(page, entries, second.values);
  const isLeft = left.isStuck || left.entries.length > 0;
  return isLeft ? 'page_ticked' : { values: second.values, failed: missed(second.values) };
}

/** Список не взял значение: его варианты читаются и выбираются кандидатом. */
async function withOptions(
  input: AtsRunInput,
  deps: AtsRunDeps,
  form: AtsForm,
  failed: readonly AtsField[],
): Promise<AtsForm | AtsRunResult> {
  // Подготовленное резюме или письмо форма не взяла: без него отклик не уходит.
  if (failed.some(isResumeFile)) return { kind: 'failed', rejected: 'resume' };
  if (failed.some((field) => isCoverLetter(field) || isCoverLetterFile(field)))
    return { kind: 'failed', rejected: 'letter' };
  const { answers } = candidateFacts(input, form.page);
  const read = new Map<string, AtsField>();
  for (const field of failed) {
    const query = (answers[field.key] ?? '').split(',')[0]!;
    const options =
      field.kind === 'combobox' && field.options.length === 0
        ? await deps.desktop.readAtsOptions(input.vacancyId, field.key, query)
        : null;
    if (options && options.length > 0) read.set(field.key, { ...field, options });
  }
  // Не то число форма отправила бы вместо ответа, поэтому и необязательное останавливает.
  const left = failed.filter(
    (field) => (field.required || isNumeric(field)) && !read.has(field.key),
  );
  if (left.length > 0) {
    const asked = new Set(askedFields(left).map((field) => field.key));
    if (asked.size < left.length) return gaveUp('field_not_set', form.host, left[0]!.key);
    return { kind: 'ask', form: withRead(form, read), rejected: [...asked] };
  }
  if (read.size === 0) return form;
  const next = withRead(form, read);
  return isBeyondForm(next.page) ? gaveUp('lists_beyond', form.host) : next;
}

const withRead = (form: AtsForm, read: ReadonlyMap<string, AtsField>): AtsForm => ({
  ...form,
  page: form.page.map((field) => read.get(field.key) ?? field),
});

const withOldOptions = (next: AtsForm, before: AtsForm): AtsForm => ({
  ...next,
  page: next.page.map((field) => {
    const old = before.page.find(({ key }) => key === field.key);
    const isLost = field.kind === 'combobox' && field.options.length === 0 && old;
    return isLost ? { ...field, options: old.options } : field;
  }),
});

/** Ответ открыл на странице новые вопросы: страница читается заново. */
async function reread(
  input: AtsRunInput,
  deps: AtsRunDeps,
  form: AtsForm,
  values: Readonly<Record<string, string>>,
): Promise<AtsForm | AtsManual> {
  const known = new Set(form.page.map((field) => field.key));
  if (Object.keys(values).every((key) => known.has(key))) return form;
  const report = await deps.desktop.readAtsForm(input.vacancyId);
  if (!report) return gaveUp('no_reread', form.host);
  const next = formOf(report, form.host, input.employer, form);
  // Прочитанные варианты города остаются: заново страница их не отдаёт.
  return 'kind' in next ? next : withOldOptions(next, form);
}

/** Отклик держат только ответы, которых кандидат ещё не дал в «Настроить». */
function waitsOnlyForAnswers(
  open: readonly AtsField[],
  page: readonly AtsField[],
  { questions }: Pick<AtsPlan, 'questions'>,
): boolean {
  const waiting = new Set(page.filter(({ waitsFor }) => waitsFor).map(({ key }) => key));
  return (
    open.every(({ key }) => waiting.has(key)) &&
    questions.every(({ key, required }) => !required || waiting.has(key))
  );
}

type Page =
  | { readonly kind: 'filled'; readonly form: AtsForm; readonly values: Filled['values'] }
  | AtsRunResult;

/** Столько раз страница заполняется заново, когда дорисовала поля, о которых не спрашивают. */
const MAX_REFILLS = 2;

/** На перечитанной странице есть вопрос, которого кандидат не видел и на который не отвечал. */
function hasNewQuestion(before: AtsForm, now: AtsForm, draft: AnswerDraft): boolean {
  const known = new Set(before.page.map((field) => field.key));
  const answers = fieldAnswers(now.page, draft);
  return askedFields(now.page).some(({ key }) => !known.has(key) && !(key in answers));
}

const isLetterField = (field: AtsField): boolean =>
  isCoverLetter(field) || isCoverLetterFile(field);

const placed = ({ page }: AtsForm, { entries }: AtsPlan): Pick<AtsForm, 'isLetterPlaced'> =>
  page.some((field) => isLetterField(field) && entries.some(({ key }) => key === field.key))
    ? { isLetterPlaced: true }
    : {};

/** Форма берёт письмо, а оно никуда не встало: отклик без него не уходит. */
const losesLetter = (input: AtsRunInput, form: AtsForm): boolean =>
  !form.isLetterPlaced && Boolean(input.letter.trim()) && takesLetter(allFields(form));

/** Поле-файл этой страницы, которому нужно письмо; текстом или раньше оно второй раз не уходит. */
function letterFilePlace({ page, passed }: AtsForm): AtsField | undefined {
  const isGiven = page.some(isCoverLetter) || takesLetter(passed);
  return page.find((field) => isCoverLetterFile(field) && (field.required || !isGiven));
}

const consentMark = ({ key, text, link }: AtsConsentRecord): string =>
  JSON.stringify([key, text, link]);

const pageFilled = (form: AtsForm, plan: AtsPlan, values: Filled['values']): Page => ({
  kind: 'filled',
  form: {
    ...form,
    ...placed(form, plan),
    consents: [
      ...form.consents,
      ...plan.consents.filter((consent) => !form.consented?.includes(consentMark(consent))),
    ],
  },
  values,
});

const consentStop = (host: string): AtsManual => ({ ...gaveUp('consent', host), consent: true });

async function fillPage(
  input: AtsRunInput,
  deps: AtsRunDeps,
  form: AtsForm,
  refills = MAX_REFILLS,
): Promise<Page> {
  const context = {
    host: form.host,
    mandateAccepted: true,
    now: input.now(),
    automatic: input.automatic,
    isLetterFactual: input.isLetterFactual,
  };
  const place = letterFilePlace(form);
  if (place && input.letter.trim() && !(input.letterFile && acceptsPdf(place)))
    return { kind: 'failed', rejected: 'letter' };
  const letterFile = place ? input.letterFile : null;
  const facts = shownFacts(candidateFacts({ ...input, letterFile }, form.page));
  const plan = planForm(form.page, facts, context);
  const open = openFields(form.page, input.draft);
  if (open.length > 0) {
    if (input.automatic && waitsOnlyForAnswers(open, form.page, plan))
      return { kind: 'ask', form, waitsForAnswers: true };
    // Без кандидата согласие не вопрос анкеты: причина остановки называется прямо.
    const isConsent = input.automatic && needsConsent(plan);
    return isConsent ? consentStop(form.host) : { kind: 'ask', form };
  }
  if (plan.questions.some((question) => question.required))
    return needsConsent(plan)
      ? consentStop(form.host)
      : gaveUp('unasked_field', form.host, plan.questions.find((one) => one.required)!.key);
  // Пустой может быть только следующая страница: добровольные вопросы или проверка перед отправкой.
  if (plan.entries.length === 0 && form.passed.length === 0)
    return gaveUp('nothing_to_fill', form.host);
  const filled = await fill(input, deps, form.page, plan.entries);
  if (!filled) return { kind: 'failed' };
  if (filled === 'page_ticked') return consentStop(form.host);
  const shown = await reread(input, deps, form, filled.values);
  // Новый вопрос кандидат видит раньше отказа: непринятое поле его не прячет.
  if (!('kind' in shown) && shown !== form && hasNewQuestion(form, shown, input.draft))
    return { kind: 'ask', form: shown };
  if (filled.failed.length > 0) {
    const next = await withOptions(input, deps, form, filled.failed);
    if ('kind' in next) return next;
    if (next !== form) return { kind: 'ask', form: next };
  }
  if ('kind' in shown) return shown;
  if (shown !== form) {
    if (missingAnswers(shown.page, input.draft) > 0) return { kind: 'ask', form: shown };
    return refills > 0 ? fillPage(input, deps, shown, refills - 1) : { kind: 'failed' };
  }
  return pageFilled(form, plan, filled.values);
}

const consentContext = (input: AtsRunInput): AtsConsentContext => ({
  applicationId: input.applicationId,
  employer: input.employer,
  command: input.automatic ? AUTO_SEND_COMMAND : SEND_COMMAND,
});

/** Страница не пустила дальше: непринятые вопросы показываются кандидату, ничего не отправлено. */
function refusedStep(input: AtsRunInput, form: AtsForm, keys: readonly string[]): AtsRunResult {
  const marked = form.page.filter((field) => keys.includes(field.key));
  const asked = askedFields(marked);
  if (input.automatic || marked.length === 0 || asked.length < marked.length)
    return { kind: 'refused', host: form.host };
  return { kind: 'ask', form, rejected: asked.map(({ key }) => key) };
}

async function turnPage(
  input: AtsRunInput,
  deps: AtsRunDeps,
  form: AtsForm,
  values: Filled['values'],
): Promise<AtsForm | AtsRunResult> {
  const step = await deps.desktop.nextAtsStep(input.vacancyId, values);
  if (!step) return { kind: 'failed' };
  if (step.state === 'captcha') return manual('captcha', form.host);
  if (step.state === 'invalid') return refusedStep(input, form, step.invalidKeys);
  if (step.state !== 'moved' || !step.form) return gaveUp(step.reason ?? 'not_moved', form.host);
  return formOf(step.form, form.host, input.employer, { ...form, passed: allFields(form) });
}

/** Причины, по которым приложение не нажало кнопку, хотя могло бы: повтор уместен. */
const RETRY: ReadonlySet<string> = new Set([
  'not_confirmed',
  'attempt_unrecorded',
  'form_not_filled',
  'confirmed_values_differ',
  'form_changed',
  'form_missing',
]);
const NO_BUTTON: ReadonlySet<string> = new Set(['submit_ambiguous', 'submit_disabled']);

function resultOfReceipt(
  receipt: AtsReceipt,
  fallbackHost: string,
  automatic?: true,
): AtsRunResult {
  const host = receipt.host || fallbackHost;
  if (receipt.outcome === 'confirmed') return { kind: 'sent', receipt: { ...receipt, host } };
  if (receipt.reason === 'already_submitted') return { kind: 'unconfirmed', host };
  if (receipt.outcome === 'rejected') return { kind: 'refused', host };
  // Заполненное окно остаётся кандидату; без него автоотклик окно не держит.
  if (receipt.outcome === 'captcha' && receipt.pressedAtMs === null)
    return automatic ? manual('captcha', host) : { kind: 'captcha', host, unpressed: true };
  if (receipt.outcome === 'code' || receipt.outcome === 'captcha')
    return { kind: receipt.outcome, host };
  if (receipt.outcome !== 'not_submitted') return { kind: 'unconfirmed', host };
  if (receipt.pressedAtMs !== null) return { kind: 'unconfirmed', host };
  if (receipt.reason && NO_BUTTON.has(receipt.reason))
    return { kind: 'failed', rejected: 'button' };
  return receipt.reason && RETRY.has(receipt.reason)
    ? { kind: 'failed' }
    : gaveUp(receipt.reason ?? 'not_pressed', host);
}

async function press(
  input: AtsRunInput,
  deps: AtsRunDeps,
  form: AtsForm,
  values: Filled['values'],
): Promise<AtsRunResult> {
  const { vacancyId } = input;
  const { consents, recorded } = form;
  const result = await sendAtsForm(
    { ...consentContext(input), vacancyId, values, consents, recorded },
    { journal: deps.journal, submit: deps.desktop.submitAtsForm, newId: deps.newId },
  );
  if (result.kind === 'unknown') return { kind: 'unconfirmed', host: form.host };
  if (result.kind === 'consent_unrecorded') return { kind: 'failed' };
  const { outcome, invalidKeys } = result.receipt;
  const isLetter = ({ key }: AtsField) => invalidKeys.includes(key);
  const letters = form.page.filter((field) => isCoverLetter(field) || isCoverLetterFile(field));
  if (!input.automatic && outcome === 'rejected' && letters.some(isLetter))
    return { kind: 'failed', rejected: 'letter_refused' };
  return resultOfReceipt(result.receipt, form.host, input.automatic);
}

/** Контакты кандидата на странице, которую при открытии формы ещё не было видно. */
const withContacts = (input: AtsRunInput, form: AtsForm): AtsRunInput =>
  input.automatic && form.passed.length > 0
    ? { ...input, draft: { ...contactDraft(form.page, input.facts), ...input.draft } }
    : input;

/** Форма прошла все страницы и нигде не попросила резюме: без нажатия такой отклик не уходит. */
const lacksResume = (input: AtsRunInput, form: AtsForm): boolean =>
  Boolean(input.automatic) && form.passed.length > 0 && !allFields(form).some(isResumeFile);

/** Форма в несколько страниц так и не спросила письмо, а кандидат об этом ещё не знает. */
const lacksLetter = (input: AtsRunInput, form: AtsForm): boolean =>
  !input.automatic &&
  !form.isLetterless &&
  form.passed.length > 0 &&
  Boolean(input.letter.trim()) &&
  !takesLetter(allFields(form));

/** До кнопки отправки не дошло: записанные согласия остаются, отклик по ним не ушёл. */
async function stopped(
  { journal }: AtsRunDeps,
  { recorded, passed, page, step }: AtsForm,
  result: AtsRunResult,
): Promise<AtsRunResult> {
  const isBroken = ['manual', 'refused', 'failed'].includes(result.kind);
  if (isBroken && (passed.length > 0 || step === 'next')) notePage(page);
  await settle(journal, recorded, 'failed');
  return result;
}

/**
 * Заполнить форму и отправить её одним нажатием. Вызывать только по команде кандидата и при
 * принятом поручении; всё, чего приложение не знает, возвращается вопросом. Согласие страницы
 * записывается до её «Далее»: нет записи — страница не уходит.
 */
export async function runAtsForm(
  start: AtsForm,
  input: AtsRunInput,
  deps: AtsRunDeps,
): Promise<AtsRunResult> {
  let form = start;
  try {
    for (let pages = 0; pages < MAX_PAGES; pages += 1) {
      const page = await fillPage(withContacts(input, form), deps, form);
      if (page.kind !== 'filled') return stopped(deps, form, page);
      if (form.step === 'submit' && lacksLetter(input, page.form)) {
        const next = { ...form, isLetterless: true as const };
        return stopped(deps, form, { kind: 'no_letter', form: next });
      }
      form = page.form;
      if (form.step === 'submit') {
        if (losesLetter(input, form))
          return stopped(deps, form, { kind: 'failed', rejected: 'letter' });
        return lacksResume(input, form)
          ? stopped(deps, form, gaveUp('no_resume_field', form.host))
          : press(input, deps, form, page.values);
      }
      const ids = await recordConsents(consentContext(input), form.consents, deps);
      if (!ids) return stopped(deps, form, { kind: 'failed' });
      const consented = [...(form.consented ?? []), ...form.consents.map(consentMark)];
      form = { ...form, consents: [], recorded: [...form.recorded, ...ids], consented };
      const next = await turnPage(input, deps, form, page.values);
      if ('kind' in next) return stopped(deps, form, next);
      const read = (key: string, query: string) =>
        deps.desktop.readAtsOptions(input.vacancyId, key, query);
      form = await withKnownOptions(next, input.facts, read);
    }
  } catch (reason) {
    await settle(deps.journal, form.recorded, 'failed');
    throw reason;
  }
  return stopped(deps, form, gaveUp('too_many_pages', form.host));
}
