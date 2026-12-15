import { evaluateRobotsPolicy } from './robotsParser';
import type { RobotsVerdictStatus } from './robotsParser';

/**
 * B204 — продукт спрашивает у площадки её собственные правила обхода.
 *
 * Разбор `robots.txt` существовал с первого среза, но никто его не звал: право
 * площадки приходило из статического реестра, а `Crawl-delay` — «опрашивать в
 * темпе самой площадки» — не приходил ниоткуда. Ответ кэшируется по хосту:
 * 168 досок работодателей живут на пяти адресах, и спрашивать один и тот же
 * `robots.txt` двести раз — ровно та невежливость, против которой тикет.
 */
export interface RobotsFetchResult {
  readonly status: number;
  readonly body: string | null;
}

export type RobotsFetcher = (robotsUrl: string) => Promise<RobotsFetchResult>;

export interface RobotsPolicy {
  readonly verdict: RobotsVerdictStatus;
  readonly crawlDelaySeconds: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Сколько записей добавляется между вычистками просроченных. */
const SWEEP_EVERY_WRITES = 2_000;

/** Директивы, которые читает разбор (`robotsParser`): остальное в кэше только занимает кучу. */
const KEPT_DIRECTIVES = new Set(['user-agent', 'allow', 'disallow', 'crawl-delay']);

/**
 * Оставляет в `robots.txt` только то, что читает разбор: комментарии, пустые строки,
 * `Sitemap` и чужие директивы не влияют на вердикт. Кэш держит ответ каждого хоста
 * сутки, хостов десятки тысяч, и целые файлы (до 256 КБ) росли в куче без предела.
 */
export function compactRobotsBody(body: string): string {
  const kept: string[] = [];
  for (const raw of body.split(/\r?\n/u)) {
    const hash = raw.indexOf('#');
    const line = (hash >= 0 ? raw.slice(0, hash) : raw).trim();
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    if (KEPT_DIRECTIVES.has(line.slice(0, colon).trim().toLowerCase())) kept.push(line);
  }
  return kept.join('\n');
}

export interface RobotsCacheStats {
  readonly origins: number;
  readonly chars: number;
}

/** Пока правило не прочитано, площадка не запрещена и не разрешена. */
const UNCONFIRMED: RobotsPolicy = { verdict: 'unconfirmed', crawlDelaySeconds: null };

export class RobotsPolicyLoader {
  private readonly fetchRobots: RobotsFetcher;
  private readonly ttlMs: number;
  private readonly cache = new Map<string, { answer: RobotsFetchResult; readAtMs: number }>();
  private readonly inFlight = new Map<string, Promise<RobotsFetchResult>>();
  private cachedChars = 0;
  private writesSinceSweep = 0;

  constructor(options: { fetchRobots: RobotsFetcher; ttlMs?: number }) {
    this.fetchRobots = options.fetchRobots;
    this.ttlMs = options.ttlMs ?? DAY_MS;
  }

  public async policyFor(
    targetUrl: string,
    nowMs: number = Date.now(),
    userAgent = '*',
  ): Promise<RobotsPolicy> {
    const target = parseUrl(targetUrl);
    if (!target) return UNCONFIRMED;

    const answer = await this.answerFor(target.origin, nowMs);
    if (!answer) return UNCONFIRMED;

    // Правило читается под тот путь, который продукт собирается запросить:
    // `Disallow: /embed/` у Greenhouse не запрещает ленту `/v1/boards/…`.
    const verdict = evaluateRobotsPolicy({
      robotsTxtContent: answer.body,
      httpStatus: answer.status,
      path: `${target.pathname}${target.search}`,
      userAgent,
    });
    return { verdict: verdict.verdict, crawlDelaySeconds: verdict.crawlDelaySeconds };
  }

  private async answerFor(origin: string, nowMs: number): Promise<RobotsFetchResult | null> {
    const cached = this.cache.get(origin);
    if (cached && nowMs - cached.readAtMs < this.ttlMs) return cached.answer;

    const pending = this.inFlight.get(origin);
    if (pending) return pending;

    const request = this.read(origin, nowMs);
    this.inFlight.set(origin, request);
    try {
      const answer = await request;
      // Недоступный `robots.txt` — не разрешение и не запрет: молчание сети
      // нельзя выдать ни за право, ни за отказ площадки.
      return answer.status === 0 ? null : answer;
    } finally {
      this.inFlight.delete(origin);
    }
  }

  private async read(origin: string, nowMs: number): Promise<RobotsFetchResult> {
    let answer: RobotsFetchResult;
    try {
      answer = await this.fetchRobots(`${origin}/robots.txt`);
    } catch {
      answer = { status: 0, body: null };
    }
    const stored: RobotsFetchResult =
      answer.body === null
        ? answer
        : { status: answer.status, body: compactRobotsBody(answer.body) };
    this.cachedChars -= this.cache.get(origin)?.answer.body?.length ?? 0;
    this.cache.set(origin, { answer: stored, readAtMs: nowMs });
    this.cachedChars += stored.body?.length ?? 0;
    this.sweepExpired(nowMs);
    return stored;
  }

  /** Размер кэша: счётчики ведутся при записи, подсчёт не обходит записи. */
  public stats(): RobotsCacheStats {
    return { origins: this.cache.size, chars: this.cachedChars };
  }

  /** Просроченный ответ всё равно перечитывается, держать его незачем. */
  private sweepExpired(nowMs: number): void {
    this.writesSinceSweep += 1;
    if (this.writesSinceSweep < SWEEP_EVERY_WRITES) return;
    this.writesSinceSweep = 0;
    for (const [origin, entry] of this.cache) {
      if (nowMs - entry.readAtMs < this.ttlMs) continue;
      this.cachedChars -= entry.answer.body?.length ?? 0;
      this.cache.delete(origin);
    }
  }
}

function parseUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}
