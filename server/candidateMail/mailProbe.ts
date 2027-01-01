import { randomUUID } from 'node:crypto';
import { sendMail, type MailSenderConfig } from './mailForward';
import { DAY_MS } from './mailRules';
import type { CandidateMailStore } from './mailStore';
import { parseLetter } from './parseLetter';

const LATE_MS = 60 * 60_000;
const ALERT_RETRY_MS = 15 * 60_000;
const SUBJECT = 'Проверка приёма писем';
const PROBE_ID = new RegExp(`^${SUBJECT} ([0-9a-f-]{36})$`, 'u');
const MISSING = 'Письма кандидатам openqareer: проверочное письмо за час не дошло до сервера. Письма от сайтов вакансий могут теряться. Проверьте отправку писем, приёмник в Cloudflare и сервер.';
const STORE_DOWN = 'Письма кандидатам openqareer: база писем не отвечает уже час. Новые письма не сохраняются.';

export interface MailProbeDeps {
  readonly store: CandidateMailStore;
  readonly sender: MailSenderConfig;
  readonly address: string;
  /** `false` — сообщение не ушло, повторить. */
  readonly alert: (text: string) => Promise<boolean>;
  readonly fetchImpl?: typeof fetch;
}
export type MailProbe = (now: Date) => Promise<void>;

/**
 * Раз в сутки письмо проходит весь путь: отправка, приёмник в Cloudflare, подпись, сервер и база.
 * Остановись приёмник, ошибок на сервере не будет: письма просто перестанут приходить.
 */
async function probeOnce({ store, sender, address, alert, fetchImpl = fetch }: MailProbeDeps, now: Date): Promise<void> {
  const after = (ms: number) => new Date(now.getTime() + ms);
  const missing = await store.takeMissingProbe(now, after(ALERT_RETRY_MS));
  if (missing && (await alert(MISSING))) await store.settleProbe(missing);
  const probeId = randomUUID();
  if (!(await store.startProbe(probeId, now, after(-DAY_MS), after(LATE_MS)))) return;
  const send = () =>
    sendMail(
      sender,
      `candidate-mail-probe/${probeId}`,
      { from: `"OpenQareer" <${sender.from}>`, to: [address], subject: `${SUBJECT} ${probeId}`, text: 'Служебное письмо, отвечать не нужно.' },
      fetchImpl,
    );
  // Ключ отправки один, поэтому повтор не даёт второго письма.
  await send().catch(send);
}

/** О сбое самой базы в ней не записать, поэтому его срок помнит процесс. */
export function createMailProbe(deps: MailProbeDeps): MailProbe {
  let alertAfter: number | null = null;
  return async (now) => {
    try {
      await probeOnce(deps, now);
      alertAfter = null;
    } catch (error) {
      alertAfter ??= now.getTime() + LATE_MS;
      if (now.getTime() >= alertAfter) alertAfter = now.getTime() + ((await deps.alert(STORE_DOWN)) ? DAY_MS : ALERT_RETRY_MS);
      throw error;
    }
  };
}

/**
 * Засчитывается только последняя проба: её номер знаем лишь мы. Остальное тоже принято, но не хранится:
 * после отказа сервис отправки может перестать писать на этот адрес.
 */
export async function takeProbe(store: CandidateMailStore, raw: Buffer): Promise<'stored'> {
  const letter = await parseLetter(raw).catch(() => null);
  const probeId = PROBE_ID.exec(letter?.subject ?? '')?.[1];
  if (probeId) await store.settleProbe(probeId);
  return 'stored';
}
