/** Сроки и пределы одни для любого хранилища: место хранения поведение писем не меняет. */
export const DAY_MS = 86_400_000;
export const LETTER_KEPT_MS = 365 * DAY_MS;
export const RAW_KEPT_MS = 30 * DAY_MS;
export const FORWARD_TRIED_MS = 7 * DAY_MS;
/** Сколько исходников держим на один ящик. Сверх предела остаётся текст письма, а база не переполняется. */
export const RAW_BYTES = { unverified: 50_000_000, verified: 200_000_000, full: 500_000_000 } as const;
export type RawLimits = Readonly<Record<keyof typeof RAW_BYTES, number>>;
export const LETTERS_SHOWN = 500;
export const UNLOCK_ATTEMPTS = 5;
export const UNLOCK_CODES_PER_DAY = 5;
export const UNLOCK_PAUSE_MS = 60_000;
export const ADDRESS_ATTEMPTS = 5;

export const rawLimitOf = (limits: RawLimits, letter: { readonly forward: string; readonly verified: boolean }): number =>
  limits[letter.forward === 'full' ? 'full' : letter.verified ? 'verified' : 'unverified'];
