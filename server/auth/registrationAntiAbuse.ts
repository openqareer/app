import { MemoryLimitStore } from './memoryLimitStore';
import type { LimitStore } from './limitStore';
import { createHash, createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { deriveKey } from './derivedHmacKey';

export interface ClientFingerprint {
  ip: string;
  subnet: string;
  userAgent: string;
  acceptLanguage: string;
  secChUa?: string;
  secChUaPlatform?: string;
  secChUaMobile?: string;
  fingerprintHash: string;
}

export interface RegistrationFingerprintLog {
  subnetHash: string;
  userAgentHash: string;
  acceptLanguageHash: string;
  clientHintsHash: string;
  fingerprintHash: string;
}

export interface VelocityLimiterOptions {
  maxRegistrationsPerSubnet?: number;
  windowMs?: number;
  /** Где живут счётчики; по умолчанию в памяти процесса. В приложении это база (B859). */
  store?: LimitStore;
}

export interface VelocityCheckResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

/**
 * Normalizes an IPv4 or IPv6 address to its provider network subnet (/24 for IPv4, /48 for IPv6).
 */
export function normalizeIpSubnet(ip: string): string {
  const input = ip.trim();
  const mappedIpv4 = input.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i)?.[1];
  const trimmed = mappedIpv4 ?? input;
  if (isIP(trimmed) === 0) return 'unknown';
  if (!trimmed) return 'unknown';

  if (trimmed === '::1' || trimmed === '127.0.0.1') {
    return trimmed === '::1' ? '::1' : '127.0.0.0/24';
  }

  // IPv4 check: e.g. 192.168.1.42 -> 192.168.1.0/24
  const ipv4Parts = trimmed.split('.');
  if (ipv4Parts.length === 4) {
    const validOctets = ipv4Parts.every((part) => {
      const num = Number(part);
      return !Number.isNaN(num) && num >= 0 && num <= 255;
    });
    if (validOctets) {
      return `${ipv4Parts[0]}.${ipv4Parts[1]}.${ipv4Parts[2]}.0/24`;
    }
  }

  // IPv6 check: e.g. 2001:0db8:85a3:... -> 2001:db8:85a3::/48
  if (trimmed.includes(':')) {
    const parts = trimmed.split('::');
    const left = parts[0] ? parts[0].split(':') : [];
    const right = parts[1] ? parts[1].split(':') : [];
    const segments = parts.length === 2
      ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right]
      : left;
    if (segments.length === 8) {
      const firstThree = segments.slice(0, 3).map((segment) => parseInt(segment, 16));
      if (firstThree.every((segment) => Number.isInteger(segment))) {
        return `${firstThree.map((segment) => segment.toString(16)).join(':')}::/48`;
      }
    }
  }

  return 'unknown';
}

/**
 * Extracts and hashes client environment signals for registration security logging (ETerapy pattern).
 */
export function parseClientFingerprint(
  headers: Record<string, string | string[] | undefined>,
  ip: string,
): ClientFingerprint {
  const userAgent = (Array.isArray(headers['user-agent'])
    ? headers['user-agent'][0]
    : headers['user-agent']) || 'unknown';

  const acceptLanguage = (Array.isArray(headers['accept-language'])
    ? headers['accept-language'][0]
    : headers['accept-language']) || 'unknown';

  const secChUa = Array.isArray(headers['sec-ch-ua'])
    ? headers['sec-ch-ua'][0]
    : headers['sec-ch-ua'];
  const secChUaPlatform = Array.isArray(headers['sec-ch-ua-platform'])
    ? headers['sec-ch-ua-platform'][0]
    : headers['sec-ch-ua-platform'];
  const secChUaMobile = Array.isArray(headers['sec-ch-ua-mobile'])
    ? headers['sec-ch-ua-mobile'][0]
    : headers['sec-ch-ua-mobile'];

  const subnet = normalizeIpSubnet(ip);

  const hashInput = `${ip}|${userAgent}|${acceptLanguage}|${secChUa || ''}|${secChUaPlatform || ''}|${secChUaMobile || ''}`;
  const fingerprintHash = createHash('sha256').update(hashInput).digest('hex');

  return {
    ip,
    subnet,
    userAgent,
    acceptLanguage,
    secChUa,
    secChUaPlatform,
    secChUaMobile,
    fingerprintHash,
  };
}

/** Возвращает корреляционные хеши без записи IP и исходных заголовков в журнал. */
export function toRegistrationFingerprintLog(
  fingerprint: ClientFingerprint,
  secret: Buffer,
): RegistrationFingerprintLog {
  const key = deriveKey(secret, 'registration-fingerprint');
  const hash = (value: string) => createHmac('sha256', key).update(value).digest('hex');
  const clientHints = [
    fingerprint.secChUa,
    fingerprint.secChUaPlatform,
    fingerprint.secChUaMobile,
  ].join('|');
  return {
    subnetHash: hash(fingerprint.subnet),
    userAgentHash: hash(fingerprint.userAgent),
    acceptLanguageHash: hash(fingerprint.acceptLanguage),
    clientHintsHash: hash(clientHints),
    fingerprintHash: hash(fingerprint.fingerprintHash),
  };
}

/**
 * Sliding window registration velocity limiter per subnet to protect against mass registration botnets.
 * Счётчики лежат в `LimitStore`: с базой они переживают перезапуск и общие для узлов (B859).
 */
export class RegistrationVelocityLimiter {
  private readonly maxRegistrations: number;
  private readonly windowMs: number;
  private readonly store: LimitStore;

  constructor(options: VelocityLimiterOptions = {}) {
    this.maxRegistrations = options.maxRegistrationsPerSubnet ?? 3;
    this.windowMs = options.windowMs ?? 3600 * 1000;
    this.store = options.store ?? new MemoryLimitStore();
  }

  async checkAndRecord(subnet: string, now: number = Date.now()): Promise<VelocityCheckResult> {
    const wait = await this.store.checkAndRecord(
      [`registration:${subnet}`],
      { max: this.maxRegistrations, windowMs: this.windowMs },
      now,
    );
    if (wait !== null) return { allowed: false, retryAfterSeconds: wait };
    return { allowed: true };
  }

  async reset(): Promise<void> {
    await this.store.clear();
  }
}

export const defaultRegistrationLimiter = new RegistrationVelocityLimiter();
