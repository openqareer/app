import { isAbsolute, resolve } from 'node:path';
import { z } from 'zod';
import { normalizeMailAddress } from './mailAddress';

/** Место писем выбирает настройка: свой файл SQLite или PostgreSQL. */
type MailStorage =
  | { readonly kind: 'sqlite'; readonly path: string }
  | { readonly kind: 'postgres'; readonly urls: readonly string[] };

export interface CandidateMailConfig {
  /** Выключено: письма не принимаются и адреса не выдаются, но удаление кабинета стирает и письма. */
  readonly enabled: boolean;
  readonly storage: MailStorage;
  readonly inboundKeys: ReadonlyMap<string, Buffer>;
  readonly forwardFrom: string;
  /** Куда раз в сутки уходит проверочное письмо; `null` — проверка выключена. */
  readonly probeAddress: string | null;
}

const KEY_BYTES = 32;
const list = (value: string | undefined): string[] =>
  (value ?? '').split(',').map((item) => item.trim()).filter((item) => item.length > 0);

const schema = z.object({
  OPENQAREER_CANDIDATE_MAIL: z.enum(['on', 'off', '']).default('off'),
  OPENQAREER_MAIL_DATABASE_PATH: z.string().optional().transform((value) => value?.trim() ?? ''),
  OPENQAREER_MAIL_POSTGRES_URLS: z.string().optional().transform(list),
  /** `номер:ключ в base64`; два ключа через запятую — на время смены. */
  OPENQAREER_MAIL_INBOUND_KEYS: z.string().optional().transform(list),
  OPENQAREER_MAIL_FORWARD_FROM: z.string().optional().transform((value) => value?.trim() ?? ''),
  /** Вида `probe.xxxxxxxx@openqareer.com`: иначе приёмник не отправит письмо на сервер. */
  OPENQAREER_MAIL_PROBE_ADDRESS: z.string().optional().transform((value) => value?.trim() ?? ''),
});

function readStorage(path: string, urls: readonly string[], appDatabasePath: string): MailStorage | undefined {
  if (path && urls.length > 0) {
    throw new Error('Письма хранятся в одном месте: задайте либо OPENQAREER_MAIL_DATABASE_PATH, либо OPENQAREER_MAIL_POSTGRES_URLS.');
  }
  if (path) {
    if (!isAbsolute(path) || !path.endsWith('.db') || resolve(path) === resolve(appDatabasePath)) {
      throw new Error('OPENQAREER_MAIL_DATABASE_PATH: нужен полный путь к отдельному файлу .db, не к общей базе.');
    }
    return { kind: 'sqlite', path };
  }
  if (urls.some((url) => !/^postgres(ql)?:\/\//u.test(url))) {
    throw new Error('OPENQAREER_MAIL_POSTGRES_URLS: нужен адрес вида postgres://… (несколько — через запятую).');
  }
  return urls.length > 0 ? { kind: 'postgres', urls } : undefined;
}

export function readCandidateMailConfig(environment: NodeJS.ProcessEnv, appDatabasePath: string): CandidateMailConfig | undefined {
  const parsed = schema.parse(environment);
  const enabled = parsed.OPENQAREER_CANDIDATE_MAIL === 'on';
  const storage = readStorage(parsed.OPENQAREER_MAIL_DATABASE_PATH, parsed.OPENQAREER_MAIL_POSTGRES_URLS, appDatabasePath);
  if (!storage) {
    if (enabled) throw new Error('OPENQAREER_CANDIDATE_MAIL=on: нужен OPENQAREER_MAIL_DATABASE_PATH или OPENQAREER_MAIL_POSTGRES_URLS.');
    return undefined;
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
  const probeAddress = normalizeMailAddress(parsed.OPENQAREER_MAIL_PROBE_ADDRESS);
  if (parsed.OPENQAREER_MAIL_PROBE_ADDRESS && !probeAddress) {
    throw new Error('OPENQAREER_MAIL_PROBE_ADDRESS: нужен адрес вида «probe.8 знаков@openqareer.com», как у кандидатов.');
  }
  return { enabled, storage, inboundKeys, forwardFrom, probeAddress };
}
