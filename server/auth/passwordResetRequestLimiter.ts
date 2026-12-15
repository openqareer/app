import { createHash } from 'node:crypto';
import type { LimitStore } from './limitStore';
import { MemoryLimitStore } from './memoryLimitStore';

const WINDOW_MS = 60 * 60 * 1_000;
const MAX_REQUESTS = 5;

function digest(scope: string, value: string): string {
  return `reset:${scope}:${createHash('sha256').update(value).digest('hex')}`;
}

export class PasswordResetRequestRateLimiter {
  constructor(private readonly store: LimitStore = new MemoryLimitStore()) {}

  /** Пауза в секундах, если лимит исчерпан; иначе `null` и запрос записан. */
  async checkAndRecord(identifier: string, clientIp: string, now = Date.now()): Promise<number | null> {
    return this.store.checkAndRecord(
      [digest('identifier', identifier.trim().toLowerCase()), digest('ip', clientIp.trim() || 'unknown')],
      { max: MAX_REQUESTS, windowMs: WINDOW_MS },
      now,
    );
  }

  async reset(): Promise<void> {
    await this.store.clear();
  }
}

export const defaultPasswordResetRequestRateLimiter = new PasswordResetRequestRateLimiter();
