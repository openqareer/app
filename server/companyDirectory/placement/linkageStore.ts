/**
 * B761: индекс «имя компании → ключ» для догона связей. В куче он занимал ≈370 МБ
 * на 1,2 млн строк справочника и жил весь проход по пулу. Лежит в отдельном файле
 * рядом с базой: запись не занимает очередь основной базы, в резервную копию файл
 * не входит, потеря файла означает пересборку. Столбец в `company_directory` не
 * взят: `nameKey` считается в JS, а справочник пишут около десяти мест.
 */
import { rmSync } from 'node:fs';
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import { nameKey } from '../freehire/freehireImport';
import type { LinkageIndex } from './placementLinkage';

/** SQLITE_CORRUPT и SQLITE_NOTADB: обрыв записи без журнала. */
const BROKEN_FILE_CODES: ReadonlySet<unknown> = new Set([11, 26]);

/** Растёт вместе с `nameKey` или раскладкой таблиц. */
const VERSION = '1';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS names (name_key TEXT PRIMARY KEY, company_key TEXT) STRICT, WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS aliases (company_key TEXT PRIMARY KEY, company_name TEXT NOT NULL) STRICT, WITHOUT ROWID;
`;

interface Statements {
  readonly add: StatementSync;
  readonly find: StatementSync;
  readonly point: StatementSync;
  readonly alias: StatementSync;
  readonly aliasName: StatementSync;
}

/** Файл рядом с основной базой; база в памяти — индекс тоже в памяти SQLite. */
function storePath(directory: DatabaseSync): string {
  const main = directory
    .prepare("SELECT file FROM pragma_database_list WHERE name = 'main'")
    .get() as { file: string } | undefined;
  return main?.file ? `${main.file.replace(/\.db$/, '')}-linkage.sqlite` : ':memory:';
}

export class LinkageStore {
  private readonly path: string;
  private db!: DatabaseSync;
  private sql!: Statements;
  private builtIndex = false;
  /** `undefined` — сборка не начата. */
  private buildCursor: string | undefined;

  constructor(private readonly directory: DatabaseSync) {
    this.path = storePath(directory);
    try {
      this.open();
      this.builtIndex = this.meta('built') === VERSION;
    } catch {
      this.recreate();
    }
  }

  get built(): boolean {
    return this.builtIndex;
  }

  /** `null` — имя носят несколько компаний. */
  readonly index: Pick<LinkageIndex, 'byName'> = {
    byName: {
      get: (key: string) => {
        const row = this.guarded(() => this.sql.find.get(key)) as
          { company_key: string | null } | undefined;
        return row ? row.company_key : undefined;
      },
    },
  };

  /** Одна страница справочника; после последней индекс отмечается достроенным. */
  buildPage(pageSize: number): void {
    // Недостроенный индекс после перезапуска выбрасывается.
    if (this.buildCursor === undefined) this.recreate();
    const rows = this.directory
      .prepare(
        `SELECT company_key AS companyKey, company_name AS companyName FROM company_directory
          WHERE company_key > ? ORDER BY company_key LIMIT ?`,
      )
      .all(this.buildCursor ?? '', pageSize) as unknown as {
      companyKey: string;
      companyName: string;
    }[];
    // Любой сбой сборки выбрасывает файл: иначе открытая транзакция держала бы BEGIN до перезапуска.
    try {
      this.writePage(rows, rows.length < pageSize);
    } catch (error) {
      this.recreate();
      throw error;
    }
  }

  private writePage(
    rows: readonly { companyKey: string; companyName: string }[],
    last: boolean,
  ): void {
    this.db.exec('BEGIN');
    for (const row of rows) {
      const name = nameKey(row.companyName);
      if (name) this.sql.add.run(name, row.companyKey);
    }
    this.db.exec('COMMIT');
    this.buildCursor = rows.at(-1)?.companyKey ?? this.buildCursor ?? '';
    if (!last) return;
    this.db.prepare(`INSERT INTO meta (key, value) VALUES ('built', ?)`).run(VERSION);
    this.builtIndex = true;
    this.buildCursor = undefined;
  }

  directoryName(companyKey: string): string | undefined {
    const alias = this.guarded(() => this.sql.aliasName.get(companyKey)) as
      { company_name: string } | undefined;
    if (alias) return alias.company_name;
    const row = this.directory
      .prepare('SELECT company_name FROM company_directory WHERE company_key = ?')
      .get(companyKey) as { company_name: string } | undefined;
    return row?.company_name;
  }

  /** Автоматически созданная компания участвует в проходе сразу. */
  remember(companyName: string, companyKey: string): void {
    this.guarded(() => {
      this.sql.point.run(nameKey(companyName), companyKey);
      this.sql.alias.run(companyKey, companyName);
    });
  }

  /** Следующий проход читает справочник заново. */
  invalidate(): void {
    this.recreate();
  }

  /** Испорченный файл выбрасывается: следующий шаг соберёт индекс заново. */
  private guarded<T>(use: () => T): T {
    try {
      return use();
    } catch (error) {
      if (BROKEN_FILE_CODES.has((error as { errcode?: number }).errcode)) this.recreate();
      throw error;
    }
  }

  private meta(key: string): string | undefined {
    return (
      this.db.prepare('SELECT value FROM meta WHERE key = ?').get(key) as
        { value: string } | undefined
    )?.value;
  }

  private recreate(): void {
    if (this.db?.isOpen) this.db.close();
    if (this.path !== ':memory:') rmSync(this.path, { force: true });
    this.builtIndex = false;
    this.buildCursor = undefined;
    this.open();
  }

  private open(): void {
    this.db = new DatabaseSync(this.path);
    this.db.exec('PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF;');
    this.db.exec(SCHEMA);
    this.sql = {
      add: this.db.prepare(
        `INSERT INTO names (name_key, company_key) VALUES (?, ?)
         ON CONFLICT(name_key) DO UPDATE SET company_key = NULL
         WHERE names.company_key IS NOT excluded.company_key`,
      ),
      find: this.db.prepare('SELECT company_key FROM names WHERE name_key = ?'),
      point: this.db.prepare('INSERT OR REPLACE INTO names (name_key, company_key) VALUES (?, ?)'),
      alias: this.db.prepare(
        'INSERT OR REPLACE INTO aliases (company_key, company_name) VALUES (?, ?)',
      ),
      aliasName: this.db.prepare('SELECT company_name FROM aliases WHERE company_key = ?'),
    };
  }
}
