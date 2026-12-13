#!/usr/bin/env node
// B851: карантин флаков. e2e-тест, который упал и прошёл при повторе в ≥2 разных ветках за 24 часа,
// попадает в e2e/quarantine.json; в CI Playwright такие тесты не запускает (grepInvert), локально
// запускает. Запись живёт, пока человек не уберёт её: карточка — в задаче, которую открывает workflow.
//
//   node scripts/flaky-quarantine.mjs [--hours 24] [--dir .flaky-cache] [--write]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { download, listRuns, readRecords } from './flaky-report.mjs';

const QUARANTINE_FILE = 'e2e/quarantine.json';
const MIN_BRANCHES = 2;

const testKey = (t) => `${t.file}|${t.title}`;

/**
 * Чистая часть. records — отчёты шардов (flaky-extract); возвращает e2e-тесты, прошедшие при повторе
 * не менее чем в двух разных ветках за окно. Упавшие насовсем (hard fail) не трогаем: это регрессия.
 */
export function quarantineCandidates(records, nowMs, hours = 24) {
  const since = nowMs - hours * 3_600_000;
  const byTest = new Map();
  for (const record of records) {
    if (record.kind !== 'e2e' || Date.parse(record.createdAt) < since) continue;
    for (const test of record.tests ?? []) {
      if (test.status !== 'flaky') continue;
      const entry = byTest.get(testKey(test)) ?? {
        file: test.file,
        title: test.title,
        branches: new Set(),
        error: test.error ?? '',
      };
      entry.branches.add(record.ref || record.sha);
      byTest.set(testKey(test), entry);
    }
  }
  return [...byTest.values()]
    .filter((entry) => entry.branches.size >= MIN_BRANCHES)
    .map(({ branches, ...rest }) => ({ ...rest, branches: branches.size }))
    .sort((a, b) => b.branches - a.branches || a.file.localeCompare(b.file));
}

/** Новые записи поверх существующего списка; уже стоящие в карантине не дублируются. */
export function mergeQuarantine(existing, candidates, today) {
  const known = new Set(existing.map(testKey));
  const added = candidates
    .filter((c) => !known.has(testKey(c)))
    .map((c) => ({ file: c.file, title: c.title, since: today, reason: c.error }));
  return { list: [...existing, ...added], added };
}

/** Регулярное выражение для `grepInvert`: полное имя теста Playwright содержит файл и заголовок. */
export function quarantinePattern(list) {
  if (list.length === 0) return null;
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(list.map((t) => `${escape(t.file)}.*${escape(t.title)}`).join('|'), 'u');
}

export function readQuarantine(file = QUARANTINE_FILE) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}

function main(argv) {
  const hours = Number(argv[argv.indexOf('--hours') + 1] || 24);
  const dir = argv.includes('--dir') ? argv[argv.indexOf('--dir') + 1] : '.flaky-cache';
  mkdirSync(dir, { recursive: true });
  for (const runId of listRuns(Math.max(1, Math.ceil(hours / 24)))) download(runId, dir);
  const candidates = quarantineCandidates(readRecords(dir), Date.now(), hours);
  const { list, added } = mergeQuarantine(
    readQuarantine(),
    candidates,
    new Date().toISOString().slice(0, 10),
  );
  console.log(JSON.stringify({ candidates: candidates.length, added }, null, 2));
  if (argv.includes('--write') && added.length > 0)
    writeFileSync(QUARANTINE_FILE, `${JSON.stringify(list, null, 2)}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
