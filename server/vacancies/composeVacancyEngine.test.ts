import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { composeVacancyEngine } from './composeVacancyEngine';
import { registrySnapshotPath } from './registrySnapshot';
import { detectLink } from '../companyDirectory/curation/adminUrl';
import { SqliteCompanyDirectoryRepository } from '../data/sqliteCompanyDirectoryRepository';
import { PLACEMENT_TABLES } from '../companyDirectory/placement/placementSchema';

/**
 * B230: HTTP-процесс и обслуживатель собирают движок из одной фабрики. Если
 * наборы площадок разойдутся, админка покажет одно, а опросы пойдут по
 * другому — поэтому снимок конфигурации из двух сборок обязан совпадать.
 */
/** Тесты не ходят за robots.txt: «не подтверждено» — площадка опрашивается. */
const offline = async () => ({ status: 0, body: null });

describe('composeVacancyEngine (B230)', () => {
  const directories: string[] = [];
  afterEach(() => {
    for (const directory of directories.splice(0))
      rmSync(directory, { recursive: true, force: true });
  });

  it('two processes on one database see the same sources and fetcher wiring', () => {
    const directory = mkdtempSync(join(tmpdir(), 'compose-engine-'));
    directories.push(directory);
    const databasePath = join(directory, 'db.sqlite');
    const fetcher = async () => [];

    const http = composeVacancyEngine({
      databasePath,
      fetchRobots: offline,
      fetcher,
      recluster: { mode: 'sync' },
    });
    const maintenance = composeVacancyEngine({
      databasePath,
      fetchRobots: offline,
      fetcher,
      recluster: { mode: 'off' },
    });

    const snapshot = (sources: ReturnType<typeof http.engine.getSources>) =>
      sources.map((s) => ({ id: s.id, type: s.type, enabled: s.enabled, url: s.targetUrl }));
    expect(snapshot(maintenance.engine.getSources())).toEqual(snapshot(http.engine.getSources()));
    expect(http.engine.getSources().length).toBeGreaterThan(0);
    // Настройки обхода hh.ru читаются из той же базы.
    expect(maintenance.hhCrawlSettings.read()).toEqual(http.hhCrawlSettings.read());

    http.close();
    maintenance.close();
  });

  it('B901: обслуживание кладёт снимок реестра, веб берёт его и видит те же площадки', () => {
    const directory = mkdtempSync(join(tmpdir(), 'compose-engine-'));
    directories.push(directory);
    const databasePath = join(directory, 'db.sqlite');
    const fetcher = async () => [];
    const base = { databasePath, fetchRobots: offline, fetcher, recluster: { mode: 'off' } } as const;
    const seed = new DatabaseSync(databasePath);
    new SqliteCompanyDirectoryRepository(seed);
    seed
      .prepare(
        `INSERT INTO company_directory (company_key, company_name, source_type, ats_provider, ats_slug, created_at, updated_at)
         VALUES ('acme', 'Acme', 'ats_direct', 'greenhouse', 'acme', 'x', 'x')`,
      )
      .run();
    seed.close();

    const lines: { message: string; fields: Record<string, unknown> }[] = [];
    const registryLog = {
      info: (fields: Record<string, unknown>, message: string) => lines.push({ message, fields }),
      warn: (fields: Record<string, unknown>, message: string) => lines.push({ message, fields }),
    };
    const maintenance = composeVacancyEngine({ ...base, registry: 'write', registryLog });
    expect(existsSync(registrySnapshotPath(databasePath))).toBe(true);
    const http = composeVacancyEngine({ ...base, registry: 'read', registryLog });
    expect(lines.map((l) => `${l.message}:${String(l.fields.source)}`)).toEqual([
      'registry-loaded:пересчёт',
      'registry-loaded:снимок',
    ]);
    // Рестарт обслуживания в течение двух часов берёт свежий снимок и не читает справочник заново.
    const restarted = composeVacancyEngine({ ...base, registry: 'write', registryLog });
    expect(lines.at(-1)?.fields.source).toBe('снимок');
    restarted.close();

    const ids = (engine: typeof http.engine) => engine.getSources().map((s) => s.id).sort();
    expect(ids(http.engine)).toEqual(ids(maintenance.engine));
    http.close();
    maintenance.close();
  });

  it('B901: пустой список компаний не пишется поверх хорошего снимка, а даёт warn', () => {
    const directory = mkdtempSync(join(tmpdir(), 'compose-engine-'));
    directories.push(directory);
    const databasePath = join(directory, 'db.sqlite');
    const seed = new DatabaseSync(databasePath);
    new SqliteCompanyDirectoryRepository(seed);
    seed.close();
    const lines: string[] = [];
    const registryLog = {
      info: (_f: Record<string, unknown>, message: string) => lines.push(message),
      warn: (_f: Record<string, unknown>, message: string) => lines.push(message),
    };
    const composed = composeVacancyEngine({
      databasePath,
      fetchRobots: offline,
      fetcher: async () => [],
      recluster: { mode: 'off' },
      registry: 'write',
      registryLog,
    });
    expect(existsSync(registrySnapshotPath(databasePath))).toBe(false);
    expect(lines).toContain('registry-snapshot-skipped-empty');
    composed.close();
  });

  it('close releases the pool store so the file can be reopened', () => {
    const directory = mkdtempSync(join(tmpdir(), 'compose-engine-'));
    directories.push(directory);
    const databasePath = join(directory, 'db.sqlite');
    const first = composeVacancyEngine({
      databasePath,
      fetchRobots: offline,
      fetcher: async () => [],
    });
    first.close();
    const second = composeVacancyEngine({
      databasePath,
      fetchRobots: offline,
      fetcher: async () => [],
    });
    expect(second.engine.poolSize).toBe(0);
    second.close();
  });

  it('B817: the worker picks up a link the admin added later, and drops it when switched off, without a restart', () => {
    const directory = mkdtempSync(join(tmpdir(), 'compose-engine-'));
    directories.push(directory);
    const databasePath = join(directory, 'db.sqlite');
    const maintenance = composeVacancyEngine({
      databasePath,
      registerRequestedAts: true,
      fetchRobots: offline,
      fetcher: async () => [],
      recluster: { mode: 'off' },
    });
    expect(maintenance.engine.getRequestedSourceSyncs()).toEqual([]);
    const db = new DatabaseSync(databasePath);
    db.exec(PLACEMENT_TABLES);
    const repo = new SqliteCompanyDirectoryRepository(db);
    db.prepare(
      `INSERT INTO company_directory (company_key, company_name, source_type, created_at, updated_at) VALUES ('acme', 'Acme', 'x', 'x', 'x')`,
    ).run();
    const curation = repo.curation();
    const url = 'https://acme.com/careers';
    const ref = curation.addLink(
      'acme',
      { type: 'site', url, detected: detectLink(new URL(url)), polled: true, comment: null },
      { id: 'u', name: 'admin' },
    );
    const queue = maintenance.engine.getRequestedSourceSyncs();
    expect(queue.map((r) => r.sourceId)).toEqual([ref.sourceId]);
    expect(maintenance.engine.getSource(ref.sourceId as string)).toMatchObject({ name: 'Acme', targetUrl: url });
    curation.setLink('acme', ref.placementId, { polled: false }, { id: 'u', name: 'admin' });
    const idle = composeVacancyEngine({ databasePath, registerRequestedAts: true, fetchRobots: offline, fetcher: async () => [] });
    expect(idle.engine.getSource(ref.sourceId as string)).toBeUndefined();
    idle.close();
    db.close();
    maintenance.close();
  });
});
