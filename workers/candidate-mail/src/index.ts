/**
 * B1013: приёмник писем на адреса кандидатов (Cloudflare Email Worker).
 * Письмо сразу уходит на сервер. Сервер не ответил — письмо ждёт в R2 и повторяется раз в минуту.
 * Не принял и R2 — ошибка наружу: Cloudflare отвечает отправителю «повторите позже».
 * Адреса и содержимое писем в журнал не пишутся.
 */
interface IncomingMessage {
  readonly from: string;
  readonly to: string;
  readonly raw: ReadableStream<Uint8Array>;
  setReject(reason: string): void;
  forward(address: string): Promise<unknown>;
}
interface StoredLetter {
  readonly customMetadata?: Record<string, string>;
  arrayBuffer(): Promise<ArrayBuffer>;
}
interface Bucket {
  put(key: string, value: ArrayBuffer, options: { customMetadata: Record<string, string> }): Promise<unknown>;
  get(key: string): Promise<StoredLetter | null>;
  delete(key: string): Promise<void>;
  list(options: { prefix: string; limit: number }): Promise<{ objects: readonly { key: string }[] }>;
}
export interface WorkerEnv {
  readonly SERVER_ORIGIN: string;
  readonly KEY_ID: string;
  /** 32 байта в base64; секрет Worker, в репозитории его нет. */
  readonly KEY: string;
  /** Куда шла почта остальных адресов до приёмника; `reject` — раньше её отклоняли. Не задано — ошибка, а не потеря письма. */
  readonly PREVIOUS_FORWARD_TO?: string;
  readonly PENDING: Bucket;
}
interface Letter {
  readonly to: string;
  readonly from: string;
  readonly receivedAt: number;
  readonly raw: ArrayBuffer;
}

const PATH = '/api/v1/integrations/candidate-mail';
const PREFIX = 'pending/';
const SERVER_TIMEOUT_MS = 10_000;
/** Сюда через сутки уходит письмо, на котором сервер ошибается. Сбой связи или занятый сервер не в счёт. */
const DEAD_PREFIX = 'dead/';
const DEAD_AFTER_MS = 24 * 60 * 60_000;
const LETTER_FAULT = /^server_(?:400|413|422|500)$/u;
const RUN_MS = 40_000;
const LISTED = 1_000;
const RESULTS = ['stored', 'duplicate', 'unknown', 'closed', 'overflow'] as const;
type Result = (typeof RESULTS)[number];
/** Вид адреса кандидата — тот же, что в `server/candidateMail/mailAddress.ts`. Служебная почта на сервер не ходит. */
const CANDIDATE_ADDRESS = /^[a-z0-9]+(?:\.[a-z0-9]+)*\.[abcdefghjkmnpqrstuvwxyz23456789]{8}@openqareer\.com$/iu;

export const isCandidateAddress = (address: string): boolean => CANDIDATE_ADDRESS.test(address.trim());

const hex = (bytes: ArrayBuffer): string => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');

async function post(env: WorkerEnv, path: string, letter: Letter): Promise<Response> {
  const values = {
    'x-oq-key': env.KEY_ID,
    'x-oq-timestamp': String(Date.now()),
    'x-oq-received': String(letter.receivedAt),
    'x-oq-to': encodeURIComponent(letter.to),
    'x-oq-from': encodeURIComponent(letter.from),
    'x-oq-length': String(letter.raw.byteLength),
    'x-oq-sha256': hex(await crypto.subtle.digest('SHA-256', letter.raw)),
  };
  const secret = Uint8Array.from(atob(env.KEY), (char) => char.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signed = new TextEncoder().encode(['POST', path, ...Object.values(values)].join('\n'));
  const signature = hex(await crypto.subtle.sign('HMAC', key, signed));
  return fetch(`${env.SERVER_ORIGIN}${path}`, {
    method: 'POST',
    headers: { ...values, 'x-oq-signature': signature, 'content-type': 'application/octet-stream' },
    body: letter.raw,
    redirect: 'error',
    signal: AbortSignal.timeout(SERVER_TIMEOUT_MS),
  });
}

async function deliver(env: WorkerEnv, letter: Letter): Promise<Result> {
  const response = await post(env, PATH, letter);
  if (!response.ok) throw new Error(`server_${response.status}`);
  const body = (await response.json()) as { data?: { result?: unknown } };
  const result = RESULTS.find((name) => name === body.data?.result);
  if (!result) throw new Error('server_answer');
  return result;
}

const reasonOf = (error: unknown): string => (error instanceof Error ? error.message.slice(0, 80) : 'unknown');

async function asBefore(message: IncomingMessage, env: WorkerEnv): Promise<void> {
  if (!env.PREVIOUS_FORWARD_TO) throw new Error('previous_route_not_set');
  if (env.PREVIOUS_FORWARD_TO === 'reject') message.setReject('Address not found');
  else await message.forward(env.PREVIOUS_FORWARD_TO);
}

/**
 * Отказ показал бы отправителю, какие адреса существуют: письмо принимается так же, как любое другое.
 * Адрес кандидата, которого сервер не знает, мог принадлежать прежней почте — ей письмо и уходит.
 */
async function dropSilently(message: IncomingMessage, env: WorkerEnv, letter: Letter, result: Result): Promise<void> {
  console.warn('candidate-mail-dropped', result);
  if (result !== 'unknown' || env.PREVIOUS_FORWARD_TO === 'reject') return;
  try {
    await asBefore(message, env);
  } catch (error) {
    console.error('candidate-mail-not-forwarded', reasonOf(error));
    await keep(env, DEAD_PREFIX, letter);
  }
}

/** Время первым: список R2 идёт по алфавиту, старые письма повторяются раньше. */
async function keep(env: WorkerEnv, prefix: string, letter: Letter): Promise<void> {
  await env.PENDING.put(`${prefix}${letter.receivedAt}-${crypto.randomUUID()}`, letter.raw, {
    customMetadata: { to: letter.to, from: letter.from, receivedAt: String(letter.receivedAt) },
  });
}

async function takeLetter(message: IncomingMessage, env: WorkerEnv): Promise<void> {
  if (!isCandidateAddress(message.to)) return asBefore(message, env);
  const letter: Letter = {
    to: message.to,
    from: message.from,
    receivedAt: Date.now(),
    raw: await new Response(message.raw).arrayBuffer(),
  };
  let result: Result;
  try {
    result = await deliver(env, letter);
  } catch (error) {
    console.error('candidate-mail-waiting', reasonOf(error));
    return keep(env, PREFIX, letter);
  }
  if (result === 'unknown' || result === 'closed') return dropSilently(message, env, letter, result);
  // Предел на сутки: отправитель повторит позже.
  if (result === 'overflow') throw new Error('mailbox_busy');
}

/** `true` — письмо больше не ждёт: принято, адреса уже нет или оно отложено в `dead/`. */
async function retryOne(env: WorkerEnv, key: string, receivedAt: number): Promise<boolean> {
  const stored = await env.PENDING.get(key);
  const { to, from } = stored?.customMetadata ?? {};
  if (stored && to) {
    const raw = await stored.arrayBuffer();
    try {
      const result = await deliver(env, { to, from: from ?? '', receivedAt, raw });
      if (result === 'overflow') throw new Error('mailbox_busy');
      if (result === 'unknown' || result === 'closed') console.warn('candidate-mail-dropped', result);
    } catch (error) {
      console.error('candidate-mail-still-waiting', reasonOf(error));
      if (!LETTER_FAULT.test(reasonOf(error)) || Date.now() - receivedAt < DEAD_AFTER_MS) return false;
      await env.PENDING.put(`${DEAD_PREFIX}${key.slice(PREFIX.length)}`, raw, { customMetadata: { ...stored.customMetadata } });
    }
  }
  await env.PENDING.delete(key);
  return true;
}

async function retryWaiting(env: WorkerEnv): Promise<void> {
  const { objects } = await env.PENDING.list({ prefix: PREFIX, limit: LISTED });
  const stopAt = Date.now() + RUN_MS;
  const timeOf = (key: string): number => Number(key.slice(key.indexOf('/') + 1).split('-', 1)[0]);
  const waiting: string[] = [];
  for (const { key } of objects) {
    if (Date.now() > stopAt || !(await retryOne(env, key, timeOf(key)))) waiting.push(key);
  }
  // Отложенные письма тоже в счёте: сообщение о задержке повторяется, пока их не разберут.
  const dead = await env.PENDING.list({ prefix: DEAD_PREFIX, limit: LISTED });
  const left = [...waiting, ...dead.objects.map(({ key }) => key)];
  const oldestAt = left.length > 0 ? Math.min(...left.map(timeOf)) : null;
  const raw = new TextEncoder().encode(JSON.stringify({ waiting: left.length, oldestAt })).buffer as ArrayBuffer;
  const response = await post(env, `${PATH}/pulse`, { to: '', from: '', receivedAt: Date.now(), raw });
  if (!response.ok) console.error('candidate-mail-pulse', response.status);
}

export default {
  email: takeLetter,
  scheduled: (_event: unknown, env: WorkerEnv): Promise<void> => retryWaiting(env),
};
