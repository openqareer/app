import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * B859: SQLite-транзакция живёт на одном соединении. Если между BEGIN и COMMIT есть await,
 * чужой запрос того же процесса выполнится внутри неё (или упрётся в «cannot start a
 * transaction within a transaction»). Тест ищет await между `exec('BEGIN…')` и ближайшим
 * `exec('COMMIT')` в том же файле.
 */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'node_modules' ? [] : sources(path);
    return /\.ts$/.test(name) && !/\.test\.ts$/.test(name) ? [path] : [];
  });
}

export function awaitsInsideTransactions(source: string): number[] {
  const lines = source.split('\n');
  const hits: number[] = [];
  let open = false;
  lines.forEach((line, index) => {
    if (/exec\(\s*['"`]BEGIN\b/.test(line)) open = true;
    else if (/exec\(\s*['"`](COMMIT|ROLLBACK)\b/.test(line)) open = false;
    else if (open && /\bawait\b/.test(line) && !/^\s*(\/\/|\*)/.test(line)) hits.push(index + 1);
  });
  return hits;
}

/** Сознательные исключения: читающая транзакция на своём соединении, записей нет (B702). */
const READ_ONLY_EXCEPTIONS = new Set(['server/seo/catalogSitemapChanged.ts']);

describe('нет await внутри транзакции', () => {
  it('ловит await между BEGIN и COMMIT', () => {
    const bad = "db.exec('BEGIN IMMEDIATE');\nconst x = await find();\ndb.exec('COMMIT');";
    expect(awaitsInsideTransactions(bad)).toEqual([2]);
    expect(awaitsInsideTransactions("db.exec('BEGIN');\nsync();\ndb.exec('COMMIT');\nawait later();")).toEqual([]);
  });

  it('в server/ транзакций с await нет', () => {
    const found = sources('server')
      .filter((file) => !READ_ONLY_EXCEPTIONS.has(file))
      .flatMap((file) =>
      awaitsInsideTransactions(readFileSync(file, 'utf8')).map((line) => `${file}:${line}`),
    );
    expect(found).toEqual([]);
  });
});

describe('транзакции регистрации и пароля живут только в хранилище (B859)', () => {
  it('в authService и authServiceCore нет BEGIN и синхронных чтений для транзакций', () => {
    for (const file of ['server/auth/authService.ts', 'server/auth/authServiceCore.ts']) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(/exec\(\s*['"`]BEGIN/u);
      expect(text, file).not.toMatch(/sqliteAccounts|findByIdSync|findByEmailSync|findByUsernameSync/u);
    }
  });
});
