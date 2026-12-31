import { z } from 'zod';

export interface CandidateMailConfig {
  /** Выключено: письма не принимаются и адреса не выдаются, но удаление кабинета стирает и письма. */
  readonly enabled: boolean;
  readonly urls: readonly string[];
  readonly inboundKeys: ReadonlyMap<string, Buffer>;
  readonly forwardFrom: string;
}

const KEY_BYTES = 32;
const list = (value: string | undefined): string[] =>
  (value ?? '').split(',').map((item) => item.trim()).filter((item) => item.length > 0);

const schema = z.object({
  OPENQAREER_CANDIDATE_MAIL: z.enum(['on', 'off', '']).default('off'),
  OPENQAREER_MAIL_POSTGRES_URLS: z.string().optional().transform(list),
  /** `номер:ключ в base64`; два ключа через запятую — на время смены. */
  OPENQAREER_MAIL_INBOUND_KEYS: z.string().optional().transform(list),
  OPENQAREER_MAIL_FORWARD_FROM: z.string().optional().transform((value) => value?.trim() ?? ''),
});

export function readCandidateMailConfig(environment: NodeJS.ProcessEnv): CandidateMailConfig | undefined {
  const parsed = schema.parse(environment);
  const enabled = parsed.OPENQAREER_CANDIDATE_MAIL === 'on';
  const urls = parsed.OPENQAREER_MAIL_POSTGRES_URLS;
  if (urls.length === 0) {
    if (enabled) throw new Error('OPENQAREER_CANDIDATE_MAIL=on: нужен OPENQAREER_MAIL_POSTGRES_URLS.');
    return undefined;
  }
  if (urls.some((url) => !/^postgres(ql)?:\/\//u.test(url))) {
    throw new Error('OPENQAREER_MAIL_POSTGRES_URLS: нужен адрес вида postgres://… (несколько — через запятую).');
  }
  const inboundKeys = new Map(
    parsed.OPENQAREER_MAIL_INBOUND_KEYS.map((item): [string, Buffer] => {
      const [id, secret] = item.split(':', 2);
      const key = Buffer.from(secret ?? '', 'base64');
      if (!/^[a-z0-9-]{1,20}$/u.test(id) || key.length !== KEY_BYTES) {
        throw new Error('OPENQAREER_MAIL_INBOUND_KEYS: нужен вид «номер:32 байта в base64».');
      }
      return [id, key];
    }),
  );
  const forwardFrom = parsed.OPENQAREER_MAIL_FORWARD_FROM;
  if (enabled && (inboundKeys.size === 0 || !/^[^\s@<>"]+@[a-z0-9.-]+$/u.test(forwardFrom))) {
    throw new Error('OPENQAREER_CANDIDATE_MAIL=on: нужны OPENQAREER_MAIL_INBOUND_KEYS и OPENQAREER_MAIL_FORWARD_FROM.');
  }
  return { enabled, urls, inboundKeys, forwardFrom };
}
