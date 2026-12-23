const POLICY = '(?:the |your |our )?privacy (?:policy|notice|statement)';
const POLICY_RU =
  'политик(?:ой|у|е) (?:конфиденциальности|обработки персональных данных|в отношении обработки персональных данных)';
/**
 * Подписи, под которыми поручено ставить галочку без нажатия кандидата: подпись должна совпасть
 * целиком. Любое лишнее слово — другая цель, срок, получатель или отрицание — оставляет её кандидату.
 */
const OWN_PROCESSING_LABELS: readonly RegExp[] = [
  `i (?:hereby )?(?:agree to|agree with|accept|acknowledge|consent to|have read|have read and (?:agree to|agree with|accept|acknowledge|understood|understand)) ${POLICY}`,
  `i (?:hereby )?(?:agree to|consent to|give my consent to|accept) the (?:processing|collection and processing) of my personal (?:data|information)(?: for (?:this|my) (?:job )?application| for the purposes? of (?:this|my) (?:job )?application)?(?: (?:in accordance with|according to|as described in) ${POLICY})?`,
  `(?:я )?(?:даю (?:сво[её] )?согласие|согласен|согласна|согласен ?\\(на\\)|согласен ?\\(согласна\\)|согласен ?/ ?согласна|соглашаюсь|согласие) на обработку (?:моих |своих )?персональных данных(?: для рассмотрения (?:моего |этого )?отклика)?(?: (?:в соответствии с|согласно) ${POLICY_RU})?`,
  `(?:я )?(?:(?:ознакомлен|ознакомлена|ознакомлен\\(а\\)|ознакомился|ознакомилась) (?:и (?:согласен|согласна|согласен\\(на\\)) )?с|согласен с|согласна с|согласен\\(на\\) с|соглашаюсь с|принимаю) ${POLICY_RU}`,
].map((pattern) => new RegExp(`^${pattern}$`, 'iu'));

export function isOwnProcessingLabel(label: string): boolean {
  const plain = label.replace(/\s+/gu, ' ').replace(/^[\s*✱]+|[\s*✱.]+$/gu, '');
  return OWN_PROCESSING_LABELS.some((pattern) => pattern.test(plain));
}
