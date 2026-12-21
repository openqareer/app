import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BulkLlmConfig } from '../providers/bulkLlmConfig';
import { SqliteBulkLlmLedger } from './sqliteBulkLlmLedger';

const limits = { runUsd: 100, dayUsd: 100, monthUsd: 1, perRequestUsd: 0.4 } as BulkLlmConfig;
const call = { runId: 'run', task: 'vacancy-fit', model: 'deepseek/deepseek-v4-flash', provider: 'p' };

describe('потолок фоновой обработки — месячный (B580, решение владельца 29.10)', () => {
  let dir = '';
  afterEach(() => {
    vi.useRealTimers();
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  function ledgerAt(iso: string) {
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse(iso));
    dir = mkdtempSync(join(tmpdir(), 'bulk-ledger-'));
    return new SqliteBulkLlmLedger(join(dir, 'ledger.db'));
  }

  function spend(ledger: SqliteBulkLlmLedger, usd: number) {
    const id = ledger.reserve(call, limits);
    expect(id).not.toBeNull();
    ledger.settle(id!, { cost: usd, promptTokens: 1, cachedTokens: 0, completionTokens: 1 });
  }

  it('расход прошлого месяца не закрывает новый месяц', () => {
    const ledger = ledgerAt('2026-10-31T12:00:00.000Z');
    spend(ledger, 0.4);
    spend(ledger, 0.4);
    expect(ledger.reserve(call, limits)).toBeNull();
    vi.setSystemTime(Date.parse('2026-11-01T00:05:00.000Z'));
    expect(ledger.reserve(call, limits)).not.toBeNull();
  });

  it('остаток в отчёте считается от начала месяца', () => {
    const ledger = ledgerAt('2026-10-31T12:00:00.000Z');
    spend(ledger, 0.4);
    vi.setSystemTime(Date.parse('2026-11-02T08:00:00.000Z'));
    spend(ledger, 0.25);
    const status = ledger.status(limits);
    expect(status.spentUsd).toBeCloseTo(0.25, 6);
    expect(status.remainingUsd).toBeCloseTo(0.75, 6);
    expect(status.limits?.monthUsd).toBe(1);
  });

  it('фактическая цена чуть выше резерва записывается, а следующий вызов проходит (28.10)', () => {
    const ledger = ledgerAt('2026-10-28T20:50:00.000Z');
    const id = ledger.reserve(call, limits);
    ledger.settle(id!, { cost: 0.4001, promptTokens: 1, cachedTokens: 0, completionTokens: 1 });
    expect(ledger.reserve(call, limits)).not.toBeNull();
    const status = ledger.status(limits);
    expect(status.spentUsd).toBeCloseTo(0.4001, 6);
    expect(status.events.some((event) => String(event.kind).startsWith('cost_exceeds_reservation:'))).toBe(true);
  });

  it('фон останавливает только фактический расход месяца у потолка', () => {
    const ledger = ledgerAt('2026-10-28T20:50:00.000Z');
    const id = ledger.reserve(call, limits);
    ledger.settle(id!, { cost: 0.9, promptTokens: 1, cachedTokens: 0, completionTokens: 1 });
    expect(ledger.reserve(call, limits)).toBeNull();
  });
});

describe('перерасход одной модели не останавливает весь фон (прод 28.10)', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });
  const roomy = { runUsd: 100, dayUsd: 100, monthUsd: 100, perRequestUsd: 0.01 } as BulkLlmConfig;
  const vertex = { ...call, model: 'gemini-3.8-flash', provider: 'gemini' };

  it('после перерасхода Vertex открыты и Vertex, и deepseek (B580: перерасход ничего не закрывает)', () => {
    dir = mkdtempSync(join(tmpdir(), 'bulk-ledger-'));
    const ledger = new SqliteBulkLlmLedger(join(dir, 'ledger.db'));
    const id = ledger.reserve(vertex, roomy);
    ledger.settle(id!, { cost: 0.010127, promptTokens: 9532, cachedTokens: 0, completionTokens: 1787 });
    expect(ledger.reserve(vertex, roomy)).not.toBeNull();
    expect(ledger.reserve(call, roomy)).not.toBeNull();
  });

  it('старая отметка без модели больше ничего не закрывает', () => {
    dir = mkdtempSync(join(tmpdir(), 'bulk-ledger-'));
    const ledger = new SqliteBulkLlmLedger(join(dir, 'ledger.db'));
    ledger.event('cost_exceeds_reservation');
    expect(ledger.reserve(call, roomy)).not.toBeNull();
  });
});

describe('причина отказа в журнале (04.11)', () => {
  it('старая таблица без столбца получает его, повторное открытие не падает', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bulk-ledger-'));
    const path = join(dir, 'ledger.db');
    const old = new DatabaseSync(path);
    old.exec(
      'CREATE TABLE bulk_llm_spend(id TEXT PRIMARY KEY,run_id TEXT NOT NULL,task TEXT NOT NULL,day TEXT NOT NULL,reserved REAL NOT NULL,cost REAL,model TEXT NOT NULL,provider TEXT NOT NULL,prompt_tokens INTEGER,cached_tokens INTEGER,completion_tokens INTEGER,batch_id TEXT,status TEXT NOT NULL,created_at TEXT NOT NULL)',
    );
    old.close();
    new SqliteBulkLlmLedger(path).close();
    const ledger = new SqliteBulkLlmLedger(path);
    const id = ledger.reserve(call, limits)!;
    ledger.release(id, 'status 400: no');
    expect(ledger.reservation(id)).toMatchObject({ status: 'rejected', cost: 0, failure: 'status 400: no' });
    ledger.close();
    rmSync(dir, { recursive: true, force: true });
  });
});

describe('суммы лимитов без чтения всей таблицы (B901)', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  function seeded() {
    dir = mkdtempSync(join(tmpdir(), 'bulk-ledger-'));
    const path = join(dir, 'ledger.db');
    const ledger = new SqliteBulkLlmLedger(path);
    const insert = ledger.db.prepare(
      `INSERT INTO bulk_llm_spend(id,run_id,task,day,reserved,cost,model,provider,status,created_at)
       VALUES(?,?,?,?,?,?,?,?,?,?)`,
    );
    insert.run('a', 'r1', 't', '2026-12-01', 0.5, 0.1, 'm', 'p', 'settled', '2026-12-01T00:00:00Z');
    insert.run('b', 'r1', 't', '2026-12-21', 0.5, 0.2, 'm', 'p', 'settled', '2026-12-21T00:00:00Z');
    insert.run('c', 'r2', 't', '2026-11-30', 0.4, null, 'm', 'p', 'reserved', '2026-11-30T00:00:00Z');
    insert.run('d', 'r2', 't', '2026-12-21', 0.3, 0.05, 'm', 'gemini', 'settled', '2026-12-21T00:00:00Z');
    return ledger;
  }

  const OLD = (db: DatabaseSync, where: string, value: string) =>
    Number(
      (
        db
          .prepare(
            `SELECT COALESCE(SUM(COALESCE(cost,reserved)),0) AS total FROM bulk_llm_spend WHERE ${where} AND provider<>'gemini'`,
          )
          .get(value) as { total: number }
      ).total,
    );

  it('дают те же числа, что прежний запрос с OR, включая висящие брони старых дней', () => {
    const ledger = seeded();
    const sum = (where: 'month' | 'day' | 'run', value: string) =>
      (ledger as unknown as { sum(w: string, v: string): number }).sum(where, value);
    expect(sum('month', '2026-12-01')).toBeCloseTo(OLD(ledger.db, '(day>=? OR cost IS NULL)', '2026-12-01'));
    expect(sum('day', '2026-12-21')).toBeCloseTo(OLD(ledger.db, '(day=? OR cost IS NULL)', '2026-12-21'));
    expect(sum('run', 'r1')).toBeCloseTo(OLD(ledger.db, 'run_id=?', 'r1'));
    expect(sum('day', '2026-12-21')).toBeCloseTo(0.2 + 0.4);
  });

  it('просрочка броней и суммы идут по индексам, а не по всей таблице', () => {
    const ledger = seeded();
    const plan = (sql: string, ...values: string[]) =>
      (ledger.db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...values) as { detail: string }[])
        .map((row) => row.detail)
        .join('\n');
    const expiry = plan(
      "SELECT 1 FROM bulk_llm_spend AS hold WHERE hold.status='reserved' AND hold.cost IS NULL AND hold.batch_id IS NULL AND hold.created_at<?",
      'x',
    );
    expect(expiry).toContain('bulk_llm_spend_open');
    // Суммы за день и месяц — только по покрывающему индексу, без обращения к таблице.
    const daySum = plan(
      "SELECT COALESCE(SUM(cost),0) FROM bulk_llm_spend WHERE day>=? AND cost IS NOT NULL AND provider<>'gemini'",
      '2026-12-01',
    );
    expect(daySum).toContain('COVERING INDEX bulk_llm_spend_day_cost');
    expect(plan("SELECT SUM(COALESCE(cost,reserved)) FROM bulk_llm_spend WHERE run_id=? AND provider<>'gemini'", 'r')).toContain('bulk_llm_spend_run');
    expect(plan("SELECT SUM(reserved) FROM bulk_llm_spend WHERE cost IS NULL AND provider<>'gemini'")).toContain('bulk_llm_spend_open');
  });
});

describe('время сумм на таблице прода (B901)', () => {
  it('на 334 тыс. строк суммы за месяц и день укладываются в доли секунды', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bulk-ledger-'));
    try {
      const ledger = new SqliteBulkLlmLedger(join(dir, 'ledger.db'));
      ledger.db.exec('BEGIN');
      const insert = ledger.db.prepare(
        `INSERT INTO bulk_llm_spend(id,run_id,task,day,reserved,cost,model,provider,status,created_at)
         VALUES(?,?,?,?,?,?,?,?,?,?)`,
      );
      for (let i = 0; i < 334_000; i += 1) {
        const day = new Date(Date.UTC(2026, 9, 19) + (i % 63) * 86_400_000).toISOString().slice(0, 10);
        insert.run(`id${i}`, `run${i % 216}`, 'vacancy-fit', day, 0.01, 0.002, 'm', 'p', 'settled', `${day}T00:00:00Z`);
      }
      ledger.db.exec('COMMIT');
      const sum = (ledger as unknown as { sum(w: string, v: string): number }).sum.bind(ledger);
      const startedAt = performance.now();
      for (let i = 0; i < 20; i += 1) {
        sum('month', '2026-12-01');
        sum('day', '2026-12-20');
      }
      const perCallMs = (performance.now() - startedAt) / 40;
      expect(perCallMs).toBeLessThan(250);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 120_000);
});
