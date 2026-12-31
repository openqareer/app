import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Заголовки запроса от приёмника писем; подпись закрывает их все. `x-oq-head` — отпечаток начала тела:
 * на всё большое письмо у приёмника не хватает процессора, а заголовки письма и любое письмо с кодом туда входят целиком.
 */
const SIGNED_HEADERS = [
  'x-oq-key',
  'x-oq-timestamp',
  'x-oq-received',
  'x-oq-to',
  'x-oq-from',
  'x-oq-length',
  'x-oq-head',
] as const;
const SIGNATURE_HEADER = 'x-oq-signature';
/** То же число — в `workers/candidate-mail/src/index.ts`. */
const SIGNED_HEAD_BYTES = 256 * 1_024;
const SIGNATURE_WINDOW_MS = 5 * 60_000;

export type SignedHeaders = Readonly<Record<(typeof SIGNED_HEADERS)[number], string>>;
type RawHeaders = Readonly<Record<string, string | string[] | undefined>>;

export function signRequest(method: string, path: string, headers: SignedHeaders, secret: Buffer): string {
  return createHmac('sha256', secret)
    .update([method, path, ...SIGNED_HEADERS.map((name) => headers[name])].join('\n'), 'utf8')
    .digest('hex');
}

/** Проверяется до чтения тела: чужой запрос не занимает память письмом на 10 МБ. */
export function verifiedHeaders(
  method: string,
  path: string,
  raw: RawHeaders,
  keys: ReadonlyMap<string, Buffer>,
  now: number,
): SignedHeaders | null {
  const values = SIGNED_HEADERS.map((name) => raw[name]);
  const signature = raw[SIGNATURE_HEADER];
  if (typeof signature !== 'string' || !values.every((value) => typeof value === 'string')) return null;
  const headers = Object.fromEntries(SIGNED_HEADERS.map((name, index) => [name, values[index]])) as SignedHeaders;
  const secret = keys.get(headers['x-oq-key']);
  const sentAt = Number(headers['x-oq-timestamp']);
  if (!secret || !Number.isFinite(sentAt) || Math.abs(now - sentAt) > SIGNATURE_WINDOW_MS) return null;
  const expected = Buffer.from(signRequest(method, path, headers, secret), 'hex');
  const actual = Buffer.from(signature, 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? headers : null;
}

export const headOf = (body: Buffer): string => createHash('sha256').update(body.subarray(0, SIGNED_HEAD_BYTES)).digest('hex');

export const bodyMatches = (headers: SignedHeaders, body: Buffer): boolean =>
  String(body.length) === headers['x-oq-length'] && headOf(body) === headers['x-oq-head'];
