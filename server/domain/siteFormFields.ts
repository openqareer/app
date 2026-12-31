import type { QuestionnaireQuestion } from '../../shared/applicationQuestionnaire';
import { AUTO_FACTS, labelFact, type LabelFact } from '../../shared/candidateField';
import { parseRecruiteeQuestions, parseTeamtailorQuestions } from './boardFormQuestions';
import { plain } from './boardFormText';
import { isRecord, QUESTION_TEXT_MAX_LENGTH } from './questionText';

/**
 * B922: обязательные поля формы работодателя из открытых ответов площадок. По ним сервер заранее видит,
 * уйдёт ли отклик без кандидата. Ответы площадок — чужие данные: незнакомый вид поля приложение не заполнит.
 */
export interface RequiredField {
  readonly label: string;
  /** `other` — выбор, галочка, место из списка и всё незнакомое: отвечает кандидат. */
  readonly kind: 'text' | 'file' | 'other';
}
export type RequiredFields = readonly RequiredField[];

type Row = Record<string, unknown>;
const rows = (value: unknown): readonly Row[] => (Array.isArray(value) ? value.filter(isRecord) : []);

/** Поле без подписи остаётся в списке: пустую подпись приложение не узнает. */
const field = (label: unknown, kind: RequiredField['kind']): RequiredField => ({
  label: typeof label === 'string' ? plain(label, QUESTION_TEXT_MAX_LENGTH) : '',
  kind,
});

const RESUME = /resume|résumé|\bcv\b|резюме/iu;
const COVER_LETTER = /cover letter|сопроводительн/iu;

const GREENHOUSE_KINDS: Readonly<Record<string, RequiredField['kind']>> = {
  input_text: 'text',
  textarea: 'text',
  input_file: 'file',
};

function greenhouseField({ label, fields }: Row): RequiredField {
  const types = rows(fields).map(({ type }) => String(type));
  // Резюме — это файл или текст одним вопросом: приложение прикладывает файл.
  const type = types.includes('input_file') ? 'input_file' : (types[0] ?? '');
  return field(label, Object.hasOwn(GREENHOUSE_KINDS, type) ? GREENHOUSE_KINDS[type]! : 'other');
}

const isHidden = ({ fields }: Row): boolean => {
  const inputs = rows(fields);
  return inputs.length > 0 && inputs.every(({ type }) => type === 'input_hidden');
};

/** Ответ Job Board API Greenhouse с `?questions=true`. */
export function greenhouseRequired(payload: unknown): RequiredFields | null {
  if (!isRecord(payload) || !Array.isArray(payload.questions)) return null;
  const asked = [...rows(payload.questions), ...rows(payload.location_questions)];
  const demographic = isRecord(payload.demographic_questions) ? rows(payload.demographic_questions.questions) : [];
  // Обработку данных для отклика приложение отмечает само, хранение и общее согласие — только кандидат.
  const consents = rows(payload.data_compliance).some(
    (one) => one.requires_consent === true || one.requires_retention_consent === true,
  );
  const compliance = rows(payload.compliance).flatMap(({ questions }) => rows(questions));
  return [
    ...asked.filter((one) => one.required === true && !isHidden(one)).map(greenhouseField),
    ...[...demographic, ...compliance].filter((one) => one.required === true).map(({ label }) => field(label, 'other')),
    ...(consents ? [field('Consent', 'other')] : []),
  ];
}

const ASHBY_KINDS: Readonly<Record<string, RequiredField['kind']>> = {
  String: 'text',
  LongText: 'text',
  Email: 'text',
  Phone: 'text',
  Url: 'text',
  SocialLink: 'text',
  File: 'file',
};

/** Ответ Ashby на `ApiJobPosting`; снятая вакансия — `null`. */
export function ashbyRequired(payload: unknown): RequiredFields | null {
  const data = isRecord(payload) ? payload.data : null;
  const posting = isRecord(data) ? data.jobPosting : null;
  const form = isRecord(posting) ? posting.applicationForm : null;
  if (!isRecord(posting) || !isRecord(form) || !Array.isArray(form.sections)) return null;
  const entries = [form, ...rows(posting.surveyForms)]
    .flatMap(({ sections }) => rows(sections))
    .flatMap(({ fieldEntries }) => rows(fieldEntries));
  if (entries.length === 0) return null;
  return entries
    .filter(({ isRequired }) => isRequired === true)
    .map(({ field: raw }) => {
      const { title, type } = isRecord(raw) ? raw : {};
      const kind = typeof type === 'string' && Object.hasOwn(ASHBY_KINDS, type) ? ASHBY_KINDS[type]! : 'other';
      return field(title, kind);
    });
}

const LEVER_LABELS: Readonly<Record<string, string>> = { name: 'Full name', email: 'Email', phone: 'Phone' };
const CONTROL = /<(?:input|select|textarea)\b[^<>]{0,2000}>/giu;
const REQUIRED = /\srequired(?=[\s=/>])/iu;
/** Вопросы работодателя лежат на странице ещё и описанием: так видны и группы галочек. */
const REQUIRED_CARD = /(?:&quot;|")required(?:&quot;|"):\s*true/iu;

function leverField(tag: string): RequiredField {
  const name = /\sname="([^"]{1,200})"/iu.exec(tag)?.[1] ?? '';
  if (Object.hasOwn(LEVER_LABELS, name)) return field(LEVER_LABELS[name], 'text');
  if (name === 'resume') return field('Resume', 'file');
  const link = /^urls\[([^\]]+)\]$/u.exec(name)?.[1];
  return link ? field(link, 'text') : field(name, 'other');
}

/** Страница `/apply` Lever; без формы отклика — `null`. */
export function leverRequired(html: string): RequiredFields | null {
  const controls = html.match(CONTROL) ?? [];
  if (!['name', 'email'].every((name) => controls.some((tag) => tag.includes(` name="${name}"`)))) return null;
  const required = controls.filter((tag) => REQUIRED.test(tag)).map(leverField);
  return REQUIRED_CARD.test(html) ? [...required, field('', 'other')] : required;
}

const BAMBOO_TEXT: ReadonlySet<string> = new Set(['firstName', 'lastName', 'email', 'phone', 'city', 'linkedinUrl']);
const BAMBOO_FILES: ReadonlySet<string> = new Set(['resumeFileId', 'coverLetterFileId']);

function bambooKind(name: string): RequiredField['kind'] {
  if (BAMBOO_TEXT.has(name)) return 'text';
  return BAMBOO_FILES.has(name) ? 'file' : 'other';
}

/** Ответ `/careers/<id>/detail` BambooHR; закрытая вакансия — `null`. */
export function bambooRequired(payload: unknown): RequiredFields | null {
  const result = isRecord(payload) ? payload.result : null;
  if (!isRecord(result) || !isRecord(result.formFields) || !isRecord(result.jobOpening)) return null;
  if (result.jobOpening.jobOpeningStatus !== 'Open') return null;
  const { customQuestions, ...standard } = result.formFields;
  return [
    ...Object.entries(standard).flatMap(([name, raw]) =>
      isRecord(raw) && raw.isRequired === true ? [field(raw.label, bambooKind(name))] : [],
    ),
    ...rows(customQuestions)
      .filter(({ isRequired }) => isRequired === true)
      .map(({ question }) => field(question, 'other')),
  ];
}

const WORKABLE_KINDS: Readonly<Record<string, RequiredField['kind']>> = {
  text: 'text',
  paragraph: 'text',
  email: 'text',
  phone: 'text',
  file: 'file',
};

/** Ответ `/api/v1/jobs/<код>/form` Workable: разделы с полями. */
export function workableRequired(payload: unknown): RequiredFields | null {
  const fields = rows(payload).flatMap((section) => rows(section.fields));
  if (fields.length === 0) return null;
  return fields
    .filter(({ required }) => required === true)
    .map(({ label, type }) =>
      field(label, typeof type === 'string' && Object.hasOwn(WORKABLE_KINDS, type) ? WORKABLE_KINDS[type]! : 'other'),
    );
}

const askedFields = (questions: readonly QuestionnaireQuestion[]): RequiredFields =>
  questions.filter(({ required }) => required).map(({ text, kind }) => field(text, kind === 'text' ? kind : 'other'));

const RECRUITEE_STANDARD: readonly (readonly [string, RequiredField])[] = [
  ['options_phone', { label: 'Phone', kind: 'text' }],
  ['options_cv', { label: 'Resume', kind: 'file' }],
  ['options_cover_letter', { label: 'Cover letter', kind: 'file' }],
  ['options_photo', { label: 'Photo', kind: 'file' }],
  ['options_title', { label: 'Title', kind: 'other' }],
  ['options_salutation', { label: 'Salutation', kind: 'other' }],
];

/** Ответ `/api/offers/<slug>` Recruitee: имя и почту форма просит всегда, остальное — по настройкам. */
export function recruiteeRequired(payload: unknown, slug: string): RequiredFields | null {
  const questions = parseRecruiteeQuestions(payload, slug);
  const offer = isRecord(payload) ? payload.offer : null;
  if (!questions || !isRecord(offer)) return null;
  const standard = RECRUITEE_STANDARD.flatMap(([option, one]) => (offer[option] === 'required' ? [one] : []));
  return [field('Full name', 'text'), field('Email', 'text'), ...standard, ...askedFields(questions)];
}

/** Подпись обязательного поля Teamtailor: звёздочка стоит в `<sup>` внутри неё. */
const STARRED_LABEL = /<label\b[^<>]{0,1000}>([^<>]{1,600})<sup\b/giu;

/** Страница формы Teamtailor; без формы отклика — `null`. */
export function teamtailorRequired(html: string, jobId: string): RequiredFields | null {
  const questions = parseTeamtailorQuestions(html, jobId);
  if (!questions) return null;
  const starred = [...html.matchAll(STARRED_LABEL)].map(([, label = '']) => field(label, RESUME.test(label) ? 'file' : 'text'));
  return [...starred, ...askedFields(questions).filter(({ kind }) => kind === 'other')];
}

const PINPOINT_TEXT: ReadonlySet<string> = new Set(['Shorttext', 'Longtext']);
const PINPOINT_QUESTION = 'Shared::Form::Questions::';
const PINPOINT_CONTACT = /\[application\]\[(?:first_name|last_name|email|phone)\]$/u;
const MAX_LABEL_HTML = 600;

/** Блоки, которые обязательного не спрашивают, если сами этого не говорят. Остальные незнакомы. */
const PINPOINT_OPTIONAL: ReadonlySet<string> = new Set([
  'Shared::Form::Address',
  'External::Jobs::Equalitymonitoring::Tsselect',
  'Shared::Thumbtack::Callout::Simplecallout',
  'External::Jobs::Applications::New',
]);

interface Script {
  readonly head: string;
  readonly body: string;
}

/** Начало тега вместе с `>`: знак внутри кавычек его не закрывает. */
const TAG_HEAD = /^(?:"[^"]*"|'[^']*'|[^"'>])*>/u;

/**
 * Разметка и сценарии страницы порознь: в JSON блоков встречаются любые теги. Комментарий, чужой
 * сценарий внутри формы или незакрытый тег могут скрыть вопрос — такая страница не читается (`null`).
 */
function splitScripts(html: string): { readonly markup: string; readonly scripts: readonly Script[] } | null {
  const [first = '', ...rest] = html.split(/<script\b/iu);
  const markup = [first];
  const scripts: Script[] = [];
  let isFormOpen = !/<\/form\b/iu.test(first);
  for (const part of rest) {
    const head = TAG_HEAD.exec(part)?.[0];
    const end = part.search(/<\/script\b/iu);
    if (head === undefined || end < head.length) return null;
    const isJson = /\stype=["']?application\/json\b/iu.test(head) || head.includes(PINPOINT_BLOCK);
    if (!isJson && isFormOpen) return null;
    if (isJson) scripts.push({ head, body: part.slice(head.length, end) });
    const after = part.slice(end);
    markup.push(after);
    isFormOpen &&= !/<\/form\b/iu.test(after);
  }
  const joined = markup.join(' ');
  return joined.includes('<!--') ? null : { markup: joined, scripts };
}

const PINPOINT_BLOCK = 'js-react-on-rails-component';
const UNKNOWN_FIELD = field('', 'other');

/** Блок страницы. Обязательное, что не распознано, остаётся в списке: ответит кандидат. */
function pinpointBlock({ head, body }: Script): RequiredField | null {
  // Общие настройки страницы: язык и адрес.
  if (/\sid=["']js-react-on-rails-context["']/u.test(head)) return null;
  const name = /\sdata-component-name=["']?([\w:]+)/u.exec(head)?.[1] ?? '';
  const payload = JSON.parse(body) as unknown;
  if (!isRecord(payload)) return UNKNOWN_FIELD;
  // Обязательность файла в блоке не указана: резюме приложение прикладывает всегда.
  if (name === 'Shared::Form::Filefield') return field(payload.labelText, 'file');
  // Обязательный телефон отмечен и подписью в разметке.
  if (name === 'Shared::Form::Phonenumberinput') return null;
  if (PINPOINT_OPTIONAL.has(name)) return (payload.required ?? false) === false ? null : UNKNOWN_FIELD;
  const details = name.startsWith(PINPOINT_QUESTION) && isRecord(payload.questionDetails) ? payload.questionDetails : null;
  if (!details) return UNKNOWN_FIELD;
  // Вопрос, который открывается ответом на другой, без него не показывают.
  if (details.required === false || payload.conditionalQuestionParentQuestionId) return null;
  return field(details.title, PINPOINT_TEXT.has(name.slice(PINPOINT_QUESTION.length)) ? 'text' : 'other');
}

/** Чужие значения в кавычках слова `required` не подменяют; важно только `aria-required="false"`. */
const withoutValues = (tag: string): string =>
  tag.replace(/"[^"]*"|'[^']*'/gu, (value) => (value.slice(1, -1) === 'false' ? '"false"' : '""'));

/** Обязательные поля в самой разметке, какими бы тегами они ни были; контакты назвали подписи. */
function pinpointControls(markup: string): RequiredFields {
  return markup
    .split(/<(?=[a-z])/iu)
    .slice(1)
    .map((part) => TAG_HEAD.exec(part)?.[0] ?? part)
    .filter((tag) => /[\s"'/](?:aria-required\b(?!=["']?false)|required\b)/iu.test(withoutValues(tag)))
    .map((tag) => /[\s"'/]name=["']([^"']+)/iu.exec(tag)?.[1] ?? '')
    .filter((name) => !PINPOINT_CONTACT.test(name))
    .map((name) =>
      field(name === 'application[process_information]' ? 'Allow us to process your personal information' : name, 'other'),
    );
}

/** Страница `/applications/new` Pinpoint: контакты в разметке, вопросы — в JSON её блоков. */
export function pinpointRequired(html: string): RequiredFields | null {
  const start = html.indexOf('id="application-form"');
  if (start < 0) return null;
  const page = splitScripts(html.slice(start));
  if (!page) return null;
  const { markup, scripts } = page;
  const contacts = markup
    .split('external-form__label--required')
    .slice(1)
    .map((part) => part.slice(part.indexOf('>') + 1, part.indexOf('>') + 1 + MAX_LABEL_HTML))
    // Резюме подписано не `label`, а заголовком: подпись кончается с любым своим блоком.
    .map((part) => part.split(/<\/(?:label|div|h\d|legend|p)\b/iu)[0] ?? '')
    .map((label) => field(label, RESUME.test(label) ? 'file' : 'text'));
  if (contacts.length === 0) return null;
  return [...contacts, ...scripts.flatMap((script) => pinpointBlock(script) ?? []), ...pinpointControls(markup)];
}

const MANATAL_TEXT: ReadonlySet<string> = new Set(['char', 'longtext']);

function manatalKind({ field_type: type, response_type: response, client_field_field_type: control }: Row): RequiredField['kind'] {
  if (type === 'resume') return 'file';
  // Срок выхода форма спрашивает списком, хотя в ответе он назван текстом.
  const isText = type === 'candidate_field' && (control === 'text' || control === 'long_text');
  return isText && MANATAL_TEXT.has(String(response)) ? 'text' : 'other';
}

const MANATAL_SELECTS: ReadonlySet<string> = new Set(['current_notice_period', 'gender', 'nationalities', 'languages', 'industries']);

/** Ответ `/api/v1.0/jobs/<номер>/application-form/` Manatal; `terms` — страница требует принять условия. */
export function manatalRequired(payload: unknown, terms: boolean): RequiredFields | null {
  const fields = rows(payload);
  if (!fields.some(({ client_field_slug: slug }) => slug === 'email')) return null;
  return [
    ...fields
      .filter(({ is_required: required }) => required !== false)
      .map((one) => {
        const kind = MANATAL_SELECTS.has(String(one.client_field_slug)) ? 'other' : manatalKind(one);
        return field(kind === 'file' ? 'Resume' : one.label, kind);
      }),
    ...(terms ? [field('I agree to the terms and conditions & privacy policy', 'other')] : []),
  ];
}

/** Настоящие формы короче: больше — чужой ответ, который не разбираем. */
const MAX_FIELDS = 100;
/** Приложение ответит на все обязательные поля само: контакты из профиля, резюме и письмо. */
export function goesWithoutCandidate(
  fields: RequiredFields,
  known: ReadonlySet<LabelFact>,
  isTicked: (label: string) => boolean = () => false,
  /** Подпись именем, которую поручено ставить. */
  isSigned: (label: string) => boolean = () => false,
): boolean {
  if (fields.length > MAX_FIELDS) return false;
  const labels = fields.map(({ label }) => label);
  return fields.every(({ label, kind }) => {
    // Галочку поручения приложение ставит само; всё остальное незнакомое — кандидат.
    if (kind === 'other') return isTicked(label);
    if (COVER_LETTER.test(label)) return true;
    if (kind === 'file') return RESUME.test(label);
    if (isSigned(label)) return known.has('fullName');
    const fact = labelFact(label, labels);
    return fact !== null && AUTO_FACTS.has(fact) && known.has(fact);
  });
}
