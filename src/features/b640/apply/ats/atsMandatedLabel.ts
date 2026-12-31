import type { MandateScope } from './atsMandate';
import { isOwnPolicyLabel, isOwnProcessingLabel } from './atsOwnConsent';

/**
 * B1012: обязательные галочки, которые кандидат поручил ставить за него (поручение v1.4): правила и
 * условия, обработка данных, верность сведений. Подпись совпадает целиком: любое лишнее слово — другая
 * цель, получатель, обязательство или факт о кандидате — оставляет её кандидату. «Условия» без слова о
 * сайте тоже его: это могут быть условия работы.
 */
const LABEL_MAX = 500;

const DOCUMENT =
  '(?:the |your |our )?(?:(?:site|website|service|general) )?(?:terms (?:and|&) conditions|terms of (?:use|service)|conditions of use|(?:site|website) (?:terms|rules)|(?:(?:applicant|candidate|data) )?privacy (?:policy|notice|statement))';
const DOCUMENTS = `${DOCUMENT}(?:(?:, and|,| and| &) ${DOCUMENT}){0,3}`;
const AGREE = '(?:agree to|agree with|accept|agree to accept|consent to)';
const DATA = 'my personal (?:data|information)';
const HIRING =
  '(?: for (?:recruitment purposes|the purposes? of (?:recruitment|(?:this|my) (?:job )?application)|(?:this|my) (?:job )?application))?';

const DOCUMENT_RU =
  '(?:(?:общими |всеми )?(?:условиями|правилами)(?: и (?:условиями|правилами))?(?: (?:использования|пользования)(?: (?:сайта|сервиса|платформы))?| (?:сайта|сервиса|платформы))|политикой (?:конфиденциальности|обработки персональных данных))';
const DOCUMENT_RU_ACCUSATIVE =
  '(?:(?:условия|правила)(?: и (?:условия|правила))?(?: (?:использования|пользования)(?: (?:сайта|сервиса|платформы))?| (?:сайта|сервиса|платформы))|политику (?:конфиденциальности|обработки персональных данных))';
const AGREE_RU = '(?:согласен|согласна|соглашаюсь|согласен ?\\(на\\)|согласен ?\\(согласна\\))';
const READ_RU = '(?:ознакомлен|ознакомлена|ознакомлен ?\\(а\\)|ознакомился|ознакомилась)';

const TERMS: readonly string[] = [
  `(?:by (?:checking|ticking) this box,? )?i (?:hereby )?(?:have read(?:,? understood,?| and understood| and understand)?,? and )?${AGREE} ${DOCUMENTS}`,
  `i have read(?: and (?:understood|understand))? ${DOCUMENTS}`,
  `do you (?:agree to|agree with|accept) ${DOCUMENTS}\\??`,
  `(?:я )?(?:${READ_RU} и )?${AGREE_RU} с ${DOCUMENT_RU}(?: и (?:с )?${DOCUMENT_RU}){0,2}`,
  `(?:я )?${READ_RU} с ${DOCUMENT_RU}(?: и (?:с )?${DOCUMENT_RU}){0,2}`,
  `(?:я )?принимаю ${DOCUMENT_RU_ACCUSATIVE}(?: и ${DOCUMENT_RU_ACCUSATIVE}){0,2}`,
];

const PROCESSING: readonly string[] = [
  `i (?:hereby )?(?:agree to|consent to) the (?:collection and )?processing of ${DATA}${HIRING}(?: (?:in accordance with|according to|as described in) ${DOCUMENTS})?`,
];

const TRUE = '(?:true|accurate|correct|complete|truthful)';
const SAID =
  '(?: (?:that )?(?:i (?:have )?(?:provided?|submitted|given)|provided|submitted|given|contained))?(?: (?:in|on|with) (?:this|my|the) (?:job |employment )?application(?: form)?(?: and (?:any )?(?:accompanying |attached |my )?(?:resume|cv))?)?';
const FALSE_ANSWERS =
  '(?:\\. ?i (?:also )?understand that (?:any )?(?:false|incomplete|misleading|inaccurate)(?: or (?:false|incomplete|misleading|inaccurate))? (?:information|statements?|answers?) (?:may|will|can) result in (?:my |the )?(?:disqualification(?: from (?:employment )?consideration)?|rejection of (?:my|this|the) application))?';
const TRUE_RU = '(?:верны|достоверны|правдивы|точны|полны|верна|достоверна|правдива|точна|полна)';
const TRUTH: readonly string[] = [
  `i (?:hereby )?(?:certify|confirm|declare|attest|affirm) that (?:all (?:of )?)?(?:the |my )?(?:information|answers|statements|details|facts)${SAID} (?:is|are) ${TRUE}(?:(?:, and|,| and) ${TRUE}){0,3}(?: to the best of my knowledge(?: and belief)?)?${FALSE_ANSWERS}`,
  `(?:я )?(?:подтверждаю|заявляю|заверяю), что (?:все )?(?:указанные |предоставленные |приведённые |приведенные )?(?:мной |мною )?(?:сведения|данные|ответы|информация)(?: (?:в|из) (?:этом |этой |моём |моем |моей )?(?:отклике|анкете|форме|резюме|заявке))? ${TRUE_RU}(?:(?:,| и) ${TRUE_RU}){0,3}`,
];

/** «Условия» без слова, чьи они: решает ссылка рядом. */
const BARE_TERMS: readonly string[] = [
  `(?:by (?:checking|ticking) this box,? )?i (?:hereby )?(?:have read(?:,? understood,?| and understood| and understand)?,? and )?${AGREE} (?:the |your |our )?(?:terms|conditions|rules|terms (?:and|&) conditions)`,
  `(?:я )?(?:${READ_RU} и )?${AGREE_RU} с (?:вашими )?(?:условиями|правилами)`,
  '(?:я )?принимаю (?:ваши )?(?:условия|правила)',
];

const whole = (patterns: readonly string[]): readonly RegExp[] =>
  patterns.map((pattern) => new RegExp(`^${pattern}$`, 'iu'));

const KINDS = [
  ['terms', whole(TERMS)],
  ['processing', whole(PROCESSING)],
  ['truth', whole(TRUTH)],
] as const;

export type MandatedLabel = (typeof KINDS)[number][0];

/** Подпись без пометок формы об обязательном поле. */
export const plainLabel = (label: string): string =>
  label
    .replace(/\s+/gu, ' ')
    .replace(/^ ?\((?:required|обязательно)\) ?/iu, '')
    .replace(
      /[ *\u2731.]*(?:this field is required|\((?:required|обязательно)\))?[ *\u2731.]*$/iu,
      '',
    )
    .replace(/^[ *\u2731]+/gu, '');

/** «Terms and conditions» сами по себе бывают и условиями работы: документ сайта называет себя прямо. */
const NAMES_SITE = /privacy|\bsite\b|website|service|of use|\p{Script=Cyrillic}/iu;

/** Что поручено подтвердить этой подписью; `null` — решает кандидат. */
export function mandatedLabel(label: string): MandatedLabel | null {
  if (label.length > LABEL_MAX) return null;
  const text = plainLabel(label);
  if (isOwnProcessingLabel(text)) return 'processing';
  const kind =
    KINDS.find(([, patterns]) => patterns.some((pattern) => pattern.test(text)))?.[0] ?? null;
  return kind === 'terms' && !NAMES_SITE.test(text) ? null : kind;
}

const BARE = whole(BARE_TERMS);

/** Подпись говорит только «согласен с условиями» или «terms and conditions»: чьи это условия, видно по ссылке. */
export const isBareTermsLabel = (label: string): boolean =>
  label.length <= LABEL_MAX && BARE.some((pattern) => pattern.test(plainLabel(label)));

/** Часть адреса целиком называет документ сайта: `terms-of-employment` сюда не входит. */
const RULES_SEGMENT =
  /^(?:(?:site|website|service|general|legal|candidate|applicant)-)?(?:terms|tos|terms-(?:and-)?conditions|terms-of-(?:use|service)|conditions-of-use|privacy|(?:data-)?privacy-(?:policy|notice|statement)|privacy-and-terms|terms-and-privacy|usloviya(?:-ispolzovaniya)?|pravila|politika(?:-konfidencialnosti|-konfidentsialnosti)?)$/u;
/** Разделы, которые о документе ничего не говорят. Любой другой раздел — незнакомый документ. */
const NEUTRAL_SEGMENT =
  /^(?:(?!hr(?:$|-(?!hr$)))[a-z]{2}(?:-[a-z]{2})?|legal|about|about-us|company|info|pages?|policies|policy|docs?|help|support)$/u;
/** Поддомен вакансий, сайта или справки; `hr` и `staff` бывают страницами для сотрудников. */
const NEUTRAL_LABEL =
  /^(?:www|careers?|jobs|boards|job-boards|apply|legal|privacy|help|support|(?!hr$)[a-z]{2})$/u;
const STAFF_LABEL = /^(?:(?:my-?)?hr|hr-.+|.+-hr|staff|employees?|people|intranet|internal)$/u;
/** Метки перехода и язык: на то, какой документ открыт, они не влияют. */
const NEUTRAL_PARAM = /^(?:utm_\w+|lang|language|locale|hl)$/u;
/** Условия работы, договор и подобное — обязательства кандидата, а не правила сайта. */
const OTHER_DUTY =
  /employ(?!er)|offer|contract|arbitrat|nda|non-?disclos|non-?compet|background|salary|candidate-?agreement|relocat|repay|bond|solicit|dogovor|trudov/iu;
const words = (text: string): string => text.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Поддомены этих адресов раздают разным владельцам. */
const SHARED_SITE =
  /^(?:github|gitlab|vercel|netlify|web|firebaseapp|herokuapp|pages|workers|onrender|notion|wixsite|wordpress|blogspot|tilda|azurewebsites|cloudfront|amazonaws|webflow|squarespace|myshopify|msk|spb|com|net|org)\.(?:io|app|com|net|dev|site|ws|ru)$/u;

/** `jobs.acme.com` и `www.acme.com` — один сайт; `acme.co.uk` и `other.co.uk` — разные. */
function siteOf(host: string): string {
  const parts = host.toLocaleLowerCase().split('.');
  const isPair =
    parts.length > 2 &&
    /^(?:co|com|org|net|gov|ac)$/u.test(parts.at(-2)!) &&
    parts.at(-1)!.length === 2;
  const site = parts.slice(-2).join('.');
  return isPair || SHARED_SITE.test(site) ? parts.slice(-3).join('.') : site;
}

/** Адрес страницы правил; незнакомый запрос или якорь может открывать другой документ. */
function isRulesPage(url: URL): boolean {
  let address: string;
  try {
    address = decodeURIComponent(url.pathname + url.search + url.hash);
  } catch {
    return false;
  }
  if (
    OTHER_DUTY.test(address) ||
    url.hash ||
    ![...url.searchParams.keys()].every((key) => NEUTRAL_PARAM.test(key))
  )
    return false;
  const parts = url.pathname.toLowerCase().replace(/_/gu, '-').split('/').filter(Boolean);
  const last = (parts.at(-1) ?? '').replace(/\.(?:html?|php|aspx?|pdf)$/u, '');
  return RULES_SEGMENT.test(last) && parts.slice(0, -1).every((part) => NEUTRAL_SEGMENT.test(part));
}

/** Что в адресе (путь или поддомен) называет другое обязательство; имя компании в домене не в счёт. */
function dutiesOf(link: string): readonly string[] {
  if (!URL.canParse(link)) return [];
  const { hostname, pathname, search, hash } = new URL(link);
  const labels = hostname.slice(0, -siteOf(hostname).length).split('.').filter(Boolean);
  let address: string;
  try {
    address = decodeURIComponent(pathname + search + hash);
  } catch {
    return [link];
  }
  const staff = labels.filter((label) => STAFF_LABEL.test(label));
  const named = [...labels, address].flatMap(
    (part) => part.match(new RegExp(OTHER_DUTY, 'giu')) ?? [],
  );
  return [...staff, ...named];
}

interface Linked {
  readonly link?: string | null;
  readonly links?: readonly string[];
}

/** Все другие обязательства из всех ссылок у галочки. */
export const otherDuties = (field: Linked): readonly string[] =>
  [field.link, ...(field.links ?? [])].flatMap((link) => (link ? dutiesOf(link) : []));

/** Подпись называет документ, а ссылка у неё ведёт на другие обязательства: решает кандидат. */
export const leadsToOtherDuty = (field: Linked): boolean => otherDuties(field).length > 0;

/** Ссылка ведёт на правила или политику площадки, где стоит форма, либо самого работодателя. */
export function linksToRules(link: string | null, host: string, employer: string): boolean {
  if (!link || !URL.canParse(link)) return false;
  const url = new URL(link);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  const site = siteOf(url.hostname);
  const labels = url.hostname.slice(0, -site.length).split('.').filter(Boolean);
  // Кадровый раздел и чужие обязательства остаются кандидату и на адресе самой формы.
  if (labels.some((label) => STAFF_LABEL.test(label) || OTHER_DUTY.test(label))) return false;
  const isKnownPlace = url.hostname === host || labels.every((label) => NEUTRAL_LABEL.test(label));
  if (!isKnownPlace || !isRulesPage(url)) return false;
  const company = words(employer);
  return site === siteOf(host) || (company.length > 2 && words(site.split('.')[0]!) === company);
}

/** Обязательная галочка с этой подписью ставится без кандидата: та же граница у сервера и приложения. */
export const isTicked = (label: string, scope: MandateScope): boolean =>
  isOwnProcessingLabel(label) ||
  (scope.policy && isOwnPolicyLabel(label)) ||
  (scope.terms && mandatedLabel(label) !== null);

const NAME = '(?:full |legal |full legal )?name(?: (?:below|here))?';
const SIGNATURE = `(?:(?:please )?(?:type|enter) your ${NAME}(?: (?:to sign|as (?:your|an) (?:electronic )?signature))?|(?:electronic |e-?)?signature(?: \\((?:please )?(?:type |enter )?(?:your )?(?:full |legal |full legal )?name\\))?|подпись(?: \\((?:фамилия и имя|полное имя)\\))?)`;
const SIGNED: readonly RegExp[] = [
  new RegExp(`^by (?:typing|entering) my ${NAME},? (?<said>.+)$`, 'iu'),
  new RegExp(`^(?<said>.+?)[.:]? ${SIGNATURE}$`, 'iu'),
  new RegExp(`^${SIGNATURE}[.:,]? (?<said>.+)$`, 'iu'),
];

/** Поле для подписи именем, под которой стоит только «сведения верны». Подпись без слов, под чем она, — кандидату. */
export function signsTruth(label: string): boolean {
  if (label.length > LABEL_MAX) return false;
  const text = plainLabel(label);
  return SIGNED.some((pattern) => {
    const said = pattern.exec(text)?.groups?.said;
    return said !== undefined && mandatedLabel(said) === 'truth';
  });
}
