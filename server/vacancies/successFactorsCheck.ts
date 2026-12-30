import type { DatabaseSync } from 'node:sqlite';

import { pagePrefix } from './linkLivenessProbe';
import {
  readSuccessFactorsPage,
  SUCCESSFACTORS_PAGE_LIMIT,
  type SuccessFactorsPage,
} from './successFactorsPage';
import * as store from './successFactorsStore';
import type { AnswerRow, PageLink } from './successFactorsStore';
import type { VacancyLink } from './vacancyPoolStore';

/**
 * B911: проверка страниц SuccessFactors. Снимает только второй ответ «закрыта» не раньше чем через
 * 12 часов, и каждый ответ — рядом (в пределах часа) с открытой страницей того же сайта. `count`
 * спрашивает и пишет в журнал, записей о вакансиях не меняет.
 */
export type SfMode = 'off' | 'count' | 'on' | 'undo';

export const sfMode = (raw: string | undefined): SfMode =>
  raw === 'count' || raw === 'on' || raw === 'undo' ? raw : 'off';

/** Снятий за сутки; пусто — 50. */
export const sfLimit = (raw: string | undefined): number =>
  /^\d{1,6}$/u.test(raw ?? '') ? Number(raw) : 50;

const PAGES_PER_TICK = 100;
const DUE_PER_TICK = 60;
const PER_SOURCE = 2;
const SOURCE_ROWS = 50;
const CONCURRENCY = 4;
const UNSEEN_AFTER_MS = 24 * 60 * 60_000;
const WITNESS_MS = 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
/** Столько проверенных у источника, чтобы доля «закрыта» выше половины его остановила. */
const HELD_FROM = 10;
const APPLY_PER_TICK = 50;
const LISTED = 30;

export interface SfReport {
  readonly mode: SfMode;
  asked: number;
  open: number;
  closed: number;
  unclear: number;
  removed: number;
  wouldRemove: number;
  restored: number;
  hosts: number;
  heldOverHalf: store.SourceShare[];
  noOpenSources: number;
  noOpenSmall: number;
  noOpenList: { source: string; asked: number }[];
  texts: Record<string, number>;
}

export interface SfCheckOptions {
  readonly database: DatabaseSync;
  readonly sources: () => readonly string[];
  readonly unseen: (sourceId: string, beforeMs: number, limit: number) => readonly VacancyLink[];
  readonly fetch: typeof fetch;
  readonly mode: () => SfMode;
  readonly limit: () => number;
  readonly expiredAt: (id: string) => string | undefined;
  readonly expire: (ids: readonly string[], atIso: string) => void;
  readonly detach: (links: readonly VacancyLink[]) => void;
  readonly reinstate: (ids: readonly string[]) => unknown;
  readonly now?: () => number;
}

interface Answer {
  readonly link: PageLink;
  readonly page: SuccessFactorsPage;
}

export class SuccessFactorsCheck {
  private running = false;
  private position: number;

  constructor(
    private readonly options: SfCheckOptions,
    start = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER),
  ) {
    this.position = start;
    options.database.exec(store.SF_TABLES);
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  async step(stopped: () => boolean = () => false): Promise<SfReport | undefined> {
    const mode = this.options.mode();
    if (mode === 'off' || this.running) return undefined;
    this.running = true;
    try {
      const report: SfReport = {
        mode,
        asked: 0,
        open: 0,
        closed: 0,
        unclear: 0,
        removed: 0,
        wouldRemove: 0,
        restored: 0,
        hosts: 0,
        heldOverHalf: [],
        noOpenSources: 0,
        noOpenSmall: 0,
        noOpenList: [],
        texts: {},
      };
      if (mode === 'undo') {
        this.undo(report);
        return report;
      }
      store.forgetOld(this.options.database, this.now());
      await this.ask(report, stopped);
      this.apply(mode, report);
      const silent = store.withoutOpen(this.options.database);
      report.noOpenSources = silent.length;
      report.noOpenSmall = silent.filter((source) => source.asked <= 2).length;
      report.noOpenList = silent.filter((source) => source.asked > 2).slice(0, LISTED);
      return report;
    } finally {
      this.running = false;
    }
  }

  /** Сначала вторые вопросы, потом новые невиденные — по кругу источников. */
  private batches(): Map<string, PageLink[]> {
    const { database } = this.options;
    const batches = new Map<string, PageLink[]>();
    let size = 0;
    const add = (link: PageLink) => {
      batches.set(link.sourceId, [...(batches.get(link.sourceId) ?? []), link]);
      size += 1;
    };
    store.dueLinks(database, this.now(), DUE_PER_TICK).forEach(add);
    const sources = this.options.sources();
    for (let turn = 0; turn < sources.length && size < PAGES_PER_TICK; turn += 1) {
      const sourceId = sources[this.position % sources.length]!;
      this.position = (this.position + 1) % sources.length;
      const links = this.options.unseen(sourceId, this.now() - UNSEEN_AFTER_MS, SOURCE_ROWS);
      const known = store.knownIds(
        database,
        links.map((link) => link.id),
      );
      links
        .filter((link) => !known.has(link.id))
        .slice(0, PER_SOURCE)
        .forEach((link) => add({ ...link, sourceId }));
    }
    return batches;
  }

  private async read(url: string): Promise<SuccessFactorsPage> {
    try {
      const response = await this.options.fetch(url, {
        redirect: 'manual',
        headers: { 'User-Agent': 'openqareer/1.0 (support@openqareer.com)' },
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status !== 200) {
        await response.body?.cancel().catch(() => {});
        return { kind: 'unclear' };
      }
      return readSuccessFactorsPage(await pagePrefix(response, SUCCESSFACTORS_PAGE_LIMIT));
    } catch {
      return { kind: 'unclear' };
    }
  }

  private async ask(report: SfReport, stopped: () => boolean): Promise<void> {
    const queue = [...this.batches()];
    const hosts = new Set<string>();
    const worker = async () => {
      for (let next = queue.shift(); next && !stopped(); next = queue.shift()) {
        const [sourceId, links] = next;
        const answers: Answer[] = [];
        for (const link of links) {
          if (URL.canParse(link.url)) hosts.add(new URL(link.url).host);
          answers.push({ link, page: await this.read(link.url) });
        }
        await this.record(sourceId, answers, report);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    report.hosts = hosts.size;
  }

  /** «Закрыта» принимается, только если сайт в тот же час показал открытую. */
  private async witnessed(sourceId: string, answers: readonly Answer[]): Promise<boolean> {
    if (answers.some(({ page }) => page.kind === 'open')) return true;
    const { database } = this.options;
    if (store.openSince(database, sourceId, this.now() - WITNESS_MS)) return true;
    const witness = store.recentOpen(database, sourceId);
    if (!witness || answers.some(({ link }) => link.id === witness.id)) return false;
    if ((await this.read(witness.url)).kind !== 'open') return false;
    store.noteOpen(database, witness, this.now());
    return true;
  }

  private async record(
    sourceId: string,
    answers: readonly Answer[],
    report: SfReport,
  ): Promise<void> {
    const { database } = this.options;
    for (const { link, page } of answers) {
      if (page.kind === 'open') store.noteOpen(database, link, this.now());
    }
    const trusted =
      answers.some(({ page }) => page.kind === 'closed') &&
      (await this.witnessed(sourceId, answers));
    for (const { link, page } of answers) {
      report.asked += 1;
      if (page.kind === 'open') report.open += 1;
      else if (page.kind === 'closed' && trusted) {
        report.closed += 1;
        report.texts[page.text] = (report.texts[page.text] ?? 0) + 1;
        store.noteClosed(database, link, page.text, this.now());
      } else {
        report.unclear += 1;
        store.noteUnclear(database, link, this.now());
      }
    }
  }

  /** Подтверждённые: `on` снимает в пределах суточного предела, `count` пишет «сняли бы». */
  private apply(mode: SfMode, report: SfReport): void {
    const { database } = this.options;
    const held = new Map<string, boolean>();
    let room = this.options.limit() - store.removedSince(database, this.now() - DAY_MS);
    for (const row of store.confirmed(database, APPLY_PER_TICK * 4)) {
      let over = held.get(row.sourceId);
      if (over === undefined) {
        const share = store.sourceShare(database, row.sourceId);
        over = share.checked >= HELD_FROM && share.closed * 2 > share.checked;
        held.set(row.sourceId, over);
        if (over) report.heldOverHalf.push(share);
      }
      if (over) continue;
      if (mode === 'count') this.note(row, report);
      else if (room > 0 && report.removed < APPLY_PER_TICK && this.remove(row, report)) room -= 1;
    }
  }

  private note(row: AnswerRow, report: SfReport): void {
    if (row.noted) return;
    report.wouldRemove += 1;
    store.markNoted(this.options.database, row.id);
    console.info(JSON.stringify({ msg: 'sf-closed-would-remove', ...row }));
  }

  private remove(row: AnswerRow, report: SfReport): boolean {
    const { database } = this.options;
    if (this.options.expiredAt(row.id) !== undefined) return false;
    // Источник перечислил её после первого «закрыта»: счёт начинается заново.
    if (store.listedSince(database, row.id, row.firstMs)) {
      // Забыть, а не записать открытой: страницу мы не читали, свидетелем она быть не может.
      store.forget(database, row.id);
      return false;
    }
    const at = this.now();
    const atIso = new Date(at).toISOString();
    store.markRemoved(database, row.id, at);
    this.options.expire([row.id], atIso);
    this.options.detach([{ id: row.id, url: row.url }]);
    report.removed += 1;
    console.info(
      JSON.stringify({
        event: 'pool_absent_removed',
        sourceId: row.sourceId,
        id: row.id,
        url: row.url,
        reason: 'sf_closed_page',
        text: row.text,
        at: atIso,
      }),
    );
    return true;
  }

  /** Возвращает только своё: время снятия в пуле совпадает с записанным. */
  private undo(report: SfReport): void {
    const { database } = this.options;
    const rows = store.removedRows(database, APPLY_PER_TICK);
    const ours = rows.filter(
      (row) => this.options.expiredAt(row.id) === new Date(row.removedMs).toISOString(),
    );
    this.options.reinstate(ours.map((row) => row.id));
    rows.forEach((row) => store.markReturned(database, row.id));
    report.restored = ours.length;
  }
}
