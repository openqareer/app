#!/usr/bin/env node
// B859: сколько групп учётных записей совпадут по канонической почте (без «+метки», точек у gmail,
// с синонимами доменов). Только чтение: база открывается readOnly, печатается одно число.
// Адреса не печатаются. Правила — копия canonicalizeEmail (server/auth/emailNormalization.ts),
// их сверяет тест scripts/count-email-collisions.test.ts.
import { DatabaseSync } from 'node:sqlite';
import { requireSqliteUsers } from './requireSqliteUsers.mjs';

const DOMAIN_SYNONYMS = { 'googlemail.com': 'gmail.com', 'ya.ru': 'yandex.ru', 'yandex.by': 'yandex.ru' };

export function canonicalEmail(email) {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf('@');
  if (at <= 0) return trimmed;
  let local = trimmed.slice(0, at);
  let domain = trimmed.slice(at + 1);
  if (DOMAIN_SYNONYMS[domain]) domain = DOMAIN_SYNONYMS[domain];
  const plus = local.indexOf('+');
  if (plus !== -1) local = local.slice(0, plus);
  if (domain === 'gmail.com') local = local.replace(/\./gu, '');
  return `${local}@${domain}`;
}

export function countCollisionGroups(database) {
  const rows = database.prepare('SELECT email FROM users WHERE email IS NOT NULL').all();
  const sizes = new Map();
  for (const { email } of rows) {
    const key = canonicalEmail(email);
    sizes.set(key, (sizes.get(key) ?? 0) + 1);
  }
  let groups = 0;
  for (const size of sizes.values()) if (size > 1) groups += 1;
  return groups;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const path = process.argv[2];
  if (!path) {
    console.error('usage: count-email-collisions.mjs <путь к базе SQLite>');
    process.exit(2);
  }
  requireSqliteUsers();
  const database = new DatabaseSync(path, { readOnly: true });
  console.log(countCollisionGroups(database));
  database.close();
}
