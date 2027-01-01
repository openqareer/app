import { t } from '../../shared/i18n/t';
import { inLanguage } from '../i18n/requestLanguage';
import { isSafeAttachment } from './attachmentSafety';
import type { CandidateMailStore, DueForward, Mailbox } from './mailStore';
import { parseLetter, type ParsedLetter } from './parseLetter';

export interface MailSenderConfig {
  readonly apiKey: string;
  readonly from: string;
  readonly publicBaseUrl: string;
}
interface OutgoingMail {
  readonly from: string;
  readonly to: readonly [string];
  readonly subject: string;
  readonly text: string;
  readonly reply_to?: string;
  readonly attachments?: readonly { readonly filename: string; readonly content: string }[];
}

const SEND_TIMEOUT_MS = 30_000;
const PER_PASS = 20;
const TAKEN_FOR_MS = 5 * 60_000;
const RETRY_MIN_MS = 60_000;
const RETRY_MAX_MS = 6 * 60 * 60_000;

const headerText = (value: string): string => value.replace(/[\p{Cc}\p{Cf}"<>\\@]+/gu, ' ').trim();

export async function sendMail(config: MailSenderConfig, key: string, mail: OutgoingMail, fetchImpl: typeof fetch): Promise<void> {
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'openqareer/1.0',
      'Idempotency-Key': key,
    },
    body: JSON.stringify(mail),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`candidate_mail_forward_${response.status}`);
}

export function fullLetter(config: MailSenderConfig, box: Mailbox, letter: ParsedLetter): OutgoingMail {
  const safe = letter.attachments.filter(isSafeAttachment);
  const held = letter.attachments.filter((attachment) => !safe.includes(attachment)).map((attachment) => attachment.name);
  const footer = [
    t('Письмо от {sender} пришло на ваш адрес {address}.', { sender: letter.fromAddress ?? '', address: box.address }),
    ...(held.length > 0 ? [t('Эти вложения не пересланы, в них могут быть программы: {names}.', { names: held.join(', ') })] : []),
  ];
  const sender = headerText(`${letter.fromName} ${letter.fromDomain ?? ''}`);
  return {
    // Домен отправителя виден всегда: имя он пишет сам и может назваться кем угодно.
    from: `"${t('{sender} (через OpenQareer)', { sender })}" <${config.from}>`,
    to: [box.personalEmail],
    subject: letter.subject || t('Письмо от работодателя'),
    text: `${letter.text}\n\n—\n${footer.join('\n')}`,
    ...(letter.replyTo ?? letter.fromAddress ? { reply_to: (letter.replyTo ?? letter.fromAddress)! } : {}),
    ...(safe.length > 0
      ? { attachments: safe.map((attachment) => ({ filename: attachment.name, content: attachment.content.toString('base64') })) }
      : {}),
  };
}

function letterNotice(config: MailSenderConfig, box: Mailbox): OutgoingMail {
  return {
    from: `"OpenQareer" <${config.from}>`,
    to: [box.personalEmail],
    subject: t('Вам пришло письмо'),
    text: t('На ваш адрес {address} пришло письмо. Прочитайте его в кабинете: {url}', { address: box.address, url: config.publicBaseUrl }),
  };
}

export async function sendUnlockCode(config: MailSenderConfig, box: Mailbox, code: string, key: string, fetchImpl: typeof fetch): Promise<void> {
  const mail = inLanguage(box.language, (): OutgoingMail => ({
    from: `"OpenQareer" <${config.from}>`,
    to: [box.personalEmail],
    subject: t('Код для доступа к письмам'),
    text: t('Код: {code}. Он действует 15 минут. Если вы его не запрашивали, никому его не сообщайте.', { code }),
  }));
  await sendMail(config, `candidate-mail-unlock/${key}`, mail, fetchImpl);
}

export interface ForwardDeps {
  readonly store: CandidateMailStore;
  readonly sender: MailSenderConfig;
  readonly accepts: (candidateId: string) => boolean;
  readonly fetchImpl?: typeof fetch;
  readonly onError: (error: unknown) => void;
}

/** По одному письму за раз: исходник весит до 10 МБ, пачка заняла бы память сервера. */
export async function forwardDue(deps: ForwardDeps, clock: () => Date): Promise<number> {
  let sent = 0;
  for (let pass = 0; pass < PER_PASS; pass += 1) {
    const now = clock();
    const [due] = await deps.store.takeForwards(now, new Date(now.getTime() + TAKEN_FOR_MS), 1);
    if (!due) break;
    try {
      const delivered = await forwardOne(deps, due);
      await deps.store.finishForward(due, delivered);
      if (delivered) sent += 1;
    } catch (error) {
      const delay = Math.min(RETRY_MIN_MS * 2 ** (due.attempts - 1), RETRY_MAX_MS);
      await deps.store.retryForward(due, new Date(clock().getTime() + delay));
      deps.onError(error);
    }
  }
  return sent;
}

async function forwardOne(deps: ForwardDeps, due: DueForward): Promise<boolean> {
  const box = await deps.store.mailbox(due.candidateId);
  if (!box || box.locked || !deps.accepts(due.candidateId)) return false;
  const letter = due.mode === 'full' && due.raw ? await parseLetter(due.raw) : null;
  const mail = inLanguage(box.language, () => (letter ? fullLetter(deps.sender, box, letter) : letterNotice(deps.sender, box)));
  await sendMail(deps.sender, `candidate-mail/${due.letterId}/${letter ? 'full' : 'notice'}`, mail, deps.fetchImpl ?? fetch);
  return true;
}
