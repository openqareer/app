/**
 * B886: площадки, названные freehire источниками вакансий компаний. Включённые по умолчанию
 * названы в DEFAULT_CAPS вместе с потолком; `OPENQAREER_PLATFORM_<ID>=on|off` включает или
 * выключает, `OPENQAREER_PLATFORM_<ID>_MAX` меняет потолок.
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
export const CONFIRMING_PLATFORM_IDS: readonly PlatformId[] = [
  'jobtech',
  'eures',
  'shine',
  'xing',
  'jobsch',
  'cbop',
  'saramin',
  'catho',
  'jobkorea',
];

/**
 * Включённые площадки и их потолки до конца копии базы 27.12 (место на диске). У JobTech
 * запас на снятые, ещё не подтверждённые карточкой.
 */
const DEFAULT_CAPS: Partial<Record<PlatformId, number>> = {
  // Первая порция до 03.01 (архитектура, 30.12); дальше — переменной `_MAX`, без выпуска.
  // Потолок считает и взятые раньше: на 30.12 их 18 087, новых до 10 000.
  trudvsem: 28_000,
  jobtech: 52_000,
  eures: 2_000,
  shine: 2_000,
  xing: 2_000,
  jobsch: 2_000,
  saramin: 500,
  catho: 500,
  jobkorea: 500,
};
/** Потолок площадки, включаемой вручную. */
const MANUAL_CAP = 100_000;

const envKey = (id: PlatformId): string => `OPENQAREER_PLATFORM_${id.toUpperCase()}`;

export function platformEnabled(id: PlatformId, env: NodeJS.ProcessEnv = process.env): boolean {
  const value = env[envKey(id)]?.trim();
  if (value === 'on') return true;
  if (value === 'off') return false;
  return DEFAULT_CAPS[id] !== undefined;
}

export function platformCap(id: PlatformId, env: NodeJS.ProcessEnv = process.env): number {
  const raw = Number(env[`${envKey(id)}_MAX`]);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return DEFAULT_CAPS[id] ?? MANUAL_CAP;
}

export const PLATFORM_DISABLED_REASON =
  'Площадка выключена: включает оркестратор источников после проверки (B886).';
