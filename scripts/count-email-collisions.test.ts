import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { canonicalizeEmail } from '../server/auth/emailNormalization';
// @ts-expect-error скрипт на JavaScript без типов
import { canonicalEmail, countCollisionGroups } from './count-email-collisions.mjs';

describe('подсчёт совпадений почты после канонизации (B859)', () => {
  it('правила скрипта совпадают с canonicalizeEmail', () => {
    for (const email of ['A.B+tag@Gmail.com', 'x@googlemail.com', 'u+1@ya.ru', 'Plain@Example.com ', 'no-at', '@x.com']) {
      expect(canonicalEmail(email)).toBe(canonicalizeEmail(email));
    }
  });

  it('печатает одно число и не пишет в базу', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'oq-collide-')), 'users.db');
    const db = new DatabaseSync(path);
    db.exec('CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT)');
    const add = db.prepare('INSERT INTO users VALUES (?, ?)');
    add.run('1', 'anna.b@gmail.com');
    add.run('2', 'AnnaB+work@googlemail.com');
    add.run('3', 'ivan@example.com');
    add.run('4', 'olga@example.com');
    add.run('5', 'olga+x@example.com');
    add.run('6', null);
    db.close();
    expect(countCollisionGroups(new DatabaseSync(path, { readOnly: true }))).toBe(2);
    const output = execFileSync(process.execPath, ['scripts/count-email-collisions.mjs', path], { encoding: 'utf8' });
    expect(output.trim()).toBe('2');
  });
});
