/**
 * B886: площадки, названные freehire источниками вакансий компаний. Каждая за своим флагом,
 * по умолчанию выключена: включает оркестратор источников после проверки и с учётом диска.
 * `OPENQAREER_PLATFORM_<ID>=on` включает, `OPENQAREER_PLATFORM_<ID>_MAX` меняет потолок.
 */
export const PLATFORM_IDS = ['trudvsem', 'jobtech', 'cbop', 'eures', 'jobbankca'] as const;
export type PlatformId = (typeof PLATFORM_IDS)[number];

/** Потолок новых вакансий с площадки до решения о диске (B878). */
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
