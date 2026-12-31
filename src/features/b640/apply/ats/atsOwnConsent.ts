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
