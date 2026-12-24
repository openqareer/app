/**
 * B886: площадки, названные freehire источниками вакансий компаний. Каждая за своим флагом,
 * по умолчанию выключена: включает оркестратор источников после проверки и с учётом диска.
 * `OPENQAREER_PLATFORM_<ID>=on` включает, `OPENQAREER_PLATFORM_<ID>_MAX` меняет потолок.
 */
export const PLATFORM_IDS = [
  'trudvsem',
  'jobtech',
  'eures',
  'jobbankca',
  'shine',
  'xing',
  'jobsch',
  'cbop',
  'saramin',
  'catho',
  'jobkorea',
] as const;
export type PlatformId = (typeof PLATFORM_IDS)[number];

/**
 * Площадки, чей полный обход проверяем (число записей сходится с названным): их список
 * подтверждает, что вакансия открыта, и она снимается по обходу, а не по возрасту.
 */
export const CONFIRMING_PLATFORM_IDS: readonly PlatformId[] = ['jobtech', 'cbop', 'saramin'];

/** Карточек площадки в пуле не больше этого до решения о диске (B878). */
const DEFAULT_CAP = 100_000;

const envKey = (id: PlatformId): string => `OPENQAREER_PLATFORM_${id.toUpperCase()}`;

export function platformEnabled(id: PlatformId, env: NodeJS.ProcessEnv = process.env): boolean {
  return env[envKey(id)]?.trim() === 'on';
}

export function platformCap(id: PlatformId, env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(env[`${envKey(id)}_MAX`]);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_CAP;
}

export const PLATFORM_DISABLED_REASON =
  'Площадка выключена: включает оркестратор источников после проверки (B886).';
