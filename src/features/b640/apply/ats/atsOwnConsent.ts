const POLICY = '(?:the |your |our )?privacy (?:policy|notice|statement)';
const POLICY_RU =
  'политик(?:ой|у|е) (?:конфиденциальности|обработки персональных данных|в отношении обработки персональных данных)';
const LAW_RU =
  '(?:федеральн(?:ым|ому) закон(?:ом|у) )?(?:от 27\\.07\\.2006 ?(?:г\\.?)? )?(?:(?:№ ?|n ?)?152-фз|фз[- ]?(?:№ ?)?152)(?: [«"]о персональных данных[»"])?';
const DATA = 'my personal (?:data|information)';
const FOR_THIS =
  '(?: for (?:this|my) (?:job )?application| for the purposes? of (?:this|my) (?:job )?application)?';
/**
 * Подписи, под которыми поручено ставить галочку: подпись должна совпасть целиком и говорить об
 * обработке данных. Любое лишнее слово — другая цель, срок, получатель или отрицание — оставляет
 * её кандидату. Правило одно и для автоотклика, и для отклика по нажатию.
 */
const OWN_PROCESSING_LABELS: readonly RegExp[] = [
  // Pinpoint: одна и та же подпись у всех его форм.
  '(?:\\(required\\) ?)?allow us to process your personal (?:information|data)',
  `i (?:hereby )?(?:agree to|consent to|give my consent to|accept) the (?:processing|collection and processing) of ${DATA}${FOR_THIS}(?: (?:in accordance with|according to|as described in) ${POLICY})?`,
  `(?:я )?(?:даю (?:сво[её] )?согласие|согласен|согласна|согласен ?\\(на\\)|согласен ?\\(согласна\\)|согласен ?/ ?согласна|соглашаюсь|согласие) на обработку (?:моих |своих )?персональных данных(?: для рассмотрения (?:моего |этого )?отклика)?(?: (?:в соответствии с|согласно) (?:${POLICY_RU}|${LAW_RU}))?`,
].map((pattern) => new RegExp(`^${pattern}$`, 'iu'));

/**
 * Обязательная галочка только о политике конфиденциальности (решение владельца 24.12.2026):
 * подпись совпадает целиком. Условия сервиса, рассылка, передача другим — уже не она.
 */
const OWN_POLICY_LABELS: readonly RegExp[] = [
  `i (?:hereby )?(?:have read and )?(?:agree to|agree with|accept) ${POLICY}`,
  '(?:я )?(?:согласен|согласна|соглашаюсь) с (?:вашей |нашей )?политикой конфиденциальности',
  '(?:я )?принимаю (?:вашу |нашу )?политику конфиденциальности',
].map((pattern) => new RegExp(`^${pattern}$`, 'iu'));

const LABEL_MAX = 500;

/** Длинная подпись говорит не только об обработке данных: она не сверяется. */
const plainLabel = (label: string): string =>
  label.length > LABEL_MAX
    ? ''
    : label.replace(/\s+/gu, ' ').replace(/^[\s*✱]+|[\s*✱.]+$/gu, '');

export function isOwnProcessingLabel(label: string): boolean {
  const plain = plainLabel(label);
  return OWN_PROCESSING_LABELS.some((pattern) => pattern.test(plain));
}

export function isOwnPolicyLabel(label: string): boolean {
  const plain = plainLabel(label);
  return OWN_POLICY_LABELS.some((pattern) => pattern.test(plain));
}

const LEGAL_FORM = String.raw`(?:,? (?:inc|llc|ltd|limited|gmbh|ag|corp|corporation|plc|s\.?a|b\.?v))?\.?`;

/** «I consent to Acme processing my personal data»: названа именно компания этой вакансии. */
export function namesEmployer(label: string, employer: string): boolean {
  const company = plainLabel(employer).replace(new RegExp(`${LEGAL_FORM}$`, 'iu'), '');
  if (company.length < 2) return false;
  const name = company.replace(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
  const pattern = `^i (?:hereby )?(?:agree to|consent to) ${name}${LEGAL_FORM}(?:['’]s)? processing (?:of )?${DATA}${FOR_THIS}$`;
  return new RegExp(pattern, 'iu').test(plainLabel(label));
}

/** Название компании на месте этой метки в шаблоне площадки. */
const COMPANY = '\u0000';
/**
 * Стандартные фразы площадок об обработке данных для этого отклика (сняты 31.12.2026): Teamtailor
 * и форма 11 bit studios на Recruitee. Совпадают целиком и только с компанией этой вакансии.
 */
const EMPLOYER_TEMPLATES: readonly string[] = [
  `Al presentar esta solicitud, acepto que he leído la Política de privacidad y confirmo que ${COMPANY} almacenará mis datos personales para poder procesar mi solicitud de empleo.`,
  `En envoyant ma candidature, je déclare avoir lu la Politique de confidentialité et je consens à ce que ${COMPANY} stocke mes données personnelles pour pouvoir traiter ma candidature. Veuillez attendre que les réponses vidéo aient fini d'être traitées avant d'envoyer votre candidature.`,
  `By submitting this application, I agree that I have read the Privacy Policy and confirm that ${COMPANY} store my personal details to be able to process my job application. Please wait for the video answers to finish processing before submitting your application.`,
  `När jag skickar in min ansökan godkänner jag att ${COMPANY} behandlar mina personuppgifter i enlighet med integritetspolicyn för att kunna hantera rekryteringsprocessen.`,
  `I hereby agree to the use of my personal data included in the recruitment application (including CV) in recruitment process for the position indicated in the job offer published by the company ${COMPANY} (here you can find our Privacy Policy).`,
];

const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
const straight = (text: string): string => text.replace(/\u2019/gu, "'");

export function isEmployerTemplate(label: string, employer: string): boolean {
  const company = plainLabel(employer).replace(new RegExp(`${LEGAL_FORM}$`, 'iu'), '');
  if (company.length < 2) return false;
  const name = `${literal(straight(company))}${LEGAL_FORM}`;
  const said = straight(plainLabel(label));
  return EMPLOYER_TEMPLATES.some((template) => {
    const pattern = literal(plainLabel(template)).replace(COMPANY, () => name);
    return new RegExp(`^${pattern}$`, 'iu').test(said);
  });
}
