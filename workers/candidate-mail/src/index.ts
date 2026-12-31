/**
 * B1013: приёмник писем на адреса кандидатов (Cloudflare Email Worker, бесплатный тариф).
 * Письмо сразу уходит на сервер и у Cloudflare не хранится. Сервер не ответил — ещё две попытки,
 * потом ошибка наружу: Cloudflare отвечает отправителю временным отказом 4xx, и он повторяет сам.
 * Адреса и содержимое писем в журнал не пишутся.
 */
interface IncomingMessage {
  readonly from: string;
  readonly to: string;
  readonly raw: ReadableStream<Uint8Array>;
  readonly rawSize: number;
  setReject(reason: string): void;
  forward(address: string): Promise<unknown>;
}
export interface WorkerEnv {
  readonly SERVER_ORIGIN: string;
  readonly KEY_ID: string;
  /** 32 байта в base64; секрет Worker, в репозитории его нет. */
  readonly KEY: string;
  /** Куда шла почта остальных адресов до приёмника; `reject` — раньше её отклоняли. Не задано — ошибка, а не потеря письма. */
  readonly PREVIOUS_FORWARD_TO?: string;
}

const PATH = '/api/v1/integrations/candidate-mail';
const SERVER_TIMEOUT_MS = 10_000;
/** Перезапуск сервера короче этих пауз: отправителю повторять не придётся. Ожидание не тратит процессор. */
const RETRY_PAUSES_MS = [2_000, 5_000] as const;
/** На бесплатном тарифе 10 мс процессора на письмо: большое тело не уложится и пропадёт без понятного отказа. */
export const LETTER_MAX_BYTES = 10 * 1_024 * 1_024;
/** Заголовки письма и письмо с кодом входят сюда целиком. То же число — в `server/candidateMail/mailSignature.ts`. */
const SIGNED_HEAD_BYTES = 256 * 1_024;
const RESULTS = ['stored', 'duplicate', 'unknown', 'closed', 'overflow'] as const;
type Result = (typeof RESULTS)[number];
/** Вид адреса кандидата — тот же, что в `server/candidateMail/mailAddress.ts`. Служебная почта на сервер не ходит. */
const CANDIDATE_ADDRESS = /^[a-z0-9]+(?:\.[a-z0-9]+)*\.[abcdefghjkmnpqrstuvwxyz23456789]{8}@openqareer\.com$/iu;

export const isCandidateAddress = (address: string): boolean => CANDIDATE_ADDRESS.test(address.trim());

const hex = (bytes: ArrayBuffer): string => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');

/** Подпись закрывает адреса, время, длину и начало тела: отпечаток всего большого письма забрал бы весь запас процессора. */
async function signedRequest(env: WorkerEnv, message: IncomingMessage): Promise<RequestInit> {
  const raw = await new Response(message.raw).arrayBuffer();
  const now = String(Date.now());
  const values = {
    'x-oq-key': env.KEY_ID,
    'x-oq-timestamp': now,
    'x-oq-received': now,
    'x-oq-to': encodeURIComponent(message.to),
    'x-oq-from': encodeURIComponent(message.from),
    'x-oq-length': String(raw.byteLength),
    'x-oq-head': hex(await crypto.subtle.digest('SHA-256', new Uint8Array(raw, 0, Math.min(raw.byteLength, SIGNED_HEAD_BYTES)))),
  };
  const secret = Uint8Array.from(atob(env.KEY), (char) => char.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signed = new TextEncoder().encode(['POST', PATH, ...Object.values(values)].join('\n'));
  const signature = hex(await crypto.subtle.sign('HMAC', key, signed));
  return {
    method: 'POST',
    headers: { ...values, 'x-oq-signature': signature, 'content-type': 'application/octet-stream' },
    body: raw,
    redirect: 'error',
  };
}

async function deliverOnce(env: WorkerEnv, request: RequestInit): Promise<Result> {
  const response = await fetch(`${env.SERVER_ORIGIN}${PATH}`, { ...request, signal: AbortSignal.timeout(SERVER_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`server_${response.status}`);
  const body = (await response.json()) as { data?: { result?: unknown } };
  const result = RESULTS.find((name) => name === body.data?.result);
  if (!result) throw new Error('server_answer');
  return result;
}

const reasonOf = (error: unknown): string => (error instanceof Error ? error.message.slice(0, 80) : 'unknown');

async function deliver(env: WorkerEnv, request: RequestInit): Promise<Result> {
  for (const pause of RETRY_PAUSES_MS) {
    try {
      return await deliverOnce(env, request);
    } catch (error) {
      console.error('candidate-mail-retry', reasonOf(error));
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
  }
  return deliverOnce(env, request);
}

async function asBefore(message: IncomingMessage, env: WorkerEnv): Promise<void> {
  if (!env.PREVIOUS_FORWARD_TO) throw new Error('previous_route_not_set');
  if (env.PREVIOUS_FORWARD_TO === 'reject') message.setReject('Address not found');
  else await message.forward(env.PREVIOUS_FORWARD_TO);
}

/**
 * Отказ показал бы отправителю, какие адреса существуют: письмо принимается так же, как любое другое.
 * Адрес кандидата, которого сервер не знает, мог принадлежать прежней почте — ей письмо и уходит.
 * Она не приняла — ошибка наружу: отправитель повторит, письмо не пропадёт.
 */
async function dropSilently(message: IncomingMessage, env: WorkerEnv, result: Result): Promise<void> {
  console.warn('candidate-mail-dropped', result);
  if (result === 'unknown' && env.PREVIOUS_FORWARD_TO !== 'reject') await asBefore(message, env);
}

async function takeLetter(message: IncomingMessage, env: WorkerEnv): Promise<void> {
  if (!isCandidateAddress(message.to)) return asBefore(message, env);
  if (message.rawSize > LETTER_MAX_BYTES) return message.setReject('Message is too large');
  const result = await deliver(env, await signedRequest(env, message));
  if (result === 'unknown' || result === 'closed') return dropSilently(message, env, result);
  // Предел на сутки: отправитель повторит позже.
  if (result === 'overflow') throw new Error('mailbox_busy');
}

export default { email: takeLetter };
