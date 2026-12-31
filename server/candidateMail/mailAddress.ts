import { randomInt } from 'node:crypto';
import { transliterated } from '../domain/profilePackageNames';

const MAIL_DOMAIN = 'openqareer.com';
/** Без 0, o, 1, l и i: адрес диктуют и переписывают с экрана. */
const TAIL_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const TAIL_LENGTH = 8;
const NAME_MAX = 30;
const NEUTRAL_NAME = 'mail';
const ALIAS = new RegExp(`^[a-z0-9]+(?:\\.[a-z0-9]+)*\\.[${TAIL_ALPHABET}]{${TAIL_LENGTH}}$`, 'u');

function latinName(displayName: string | null): string {
  const plain = transliterated((displayName ?? '').toLocaleLowerCase('ru'))
    .normalize('NFKD')
    .replace(/\p{M}/gu, '');
  // Письменность не перевелась целиком: обрывок имени хуже нейтрального начала.
  if (/[^\p{Script=Latin}\p{N}\p{P}\p{Z}\p{S}]/u.test(plain)) return NEUTRAL_NAME;
  const words = plain.replace(/['’`ʼ]/gu, '').match(/[a-z0-9]+/gu) ?? [];
  const name = words.join('.').slice(0, NAME_MAX).replace(/\.+$/u, '');
  return name || NEUTRAL_NAME;
}

/** `имя.фамилия.xxxxxxxx@openqareer.com`: хвост случайный, поэтому адрес нельзя угадать по имени. */
export function newMailAddress(displayName: string | null): string {
  const tail = Array.from({ length: TAIL_LENGTH }, () => TAIL_ALPHABET[randomInt(TAIL_ALPHABET.length)]);
  return `${latinName(displayName)}.${tail.join('')}@${MAIL_DOMAIN}`;
}

/** Адрес нашего вида в едином написании; `null` — чужой адрес или другой домен. */
export function normalizeMailAddress(value: string): string | null {
  const [local, domain, ...rest] = value.trim().toLowerCase().split('@');
  return rest.length === 0 && domain === MAIL_DOMAIN && local && ALIAS.test(local) ? `${local}@${domain}` : null;
}
