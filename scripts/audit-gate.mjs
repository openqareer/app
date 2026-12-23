// Full-tree dependency audit with dated, named exceptions.
//
// `npm audit --audit-level=high` has no way to skip one advisory, so a single
// advisory without a patched release stops every merge and deploy. This gate
// keeps the same bar (no high or critical advisory) and lets a listed advisory
// through until its date. Production dependencies are audited separately in CI
// with no exceptions at all.
//
// B884: only an advisory the change itself adds is red. One that the base branch
// (AUDIT_BASE) already has is a warning — the hourly "Audit main" workflow tracks it.
// Whenever the base cannot be read or audited, every advisory is red.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Advisories allowed through until `until` (inclusive, UTC date). Empty: the picomatch
 * exception (GHSA-fc5q-39xc-vjpf) left on 22.11 — GitHub withdrew the advisory on 18.11
 * and `npm audit` no longer reports it (B705).
 */
export const EXCEPTIONS = [];

const BLOCKING = new Set(['high', 'critical']);

function advisoryId(advisory) {
  const url = typeof advisory.url === 'string' ? advisory.url : '';
  return url.slice(url.lastIndexOf('/') + 1) || String(advisory.source ?? 'unknown');
}

/** Returns the high and critical advisories that no live exception covers. */
export function blockingAdvisories(report, exceptions, today) {
  const allowed = new Set(
    exceptions.filter((entry) => entry.until >= today).map((entry) => entry.id),
  );
  const found = new Map();
  for (const [packageName, entry] of Object.entries(report.vulnerabilities ?? {})) {
    for (const advisory of entry.via ?? []) {
      if (typeof advisory !== 'object' || advisory === null) continue;
      if (!BLOCKING.has(advisory.severity)) continue;
      const id = advisoryId(advisory);
      if (allowed.has(id)) continue;
      // Keyed by package too: a new vulnerable package under a known advisory is new.
      found.set(`${id} ${packageName}`, {
        id,
        packageName,
        severity: advisory.severity,
        title: advisory.title,
        range: advisory.range,
      });
    }
  }
  return [...found.values()];
}

function auditReport(exec, args = [], cwd = process.cwd()) {
  let output;
  try {
    output = exec('npm', ['audit', '--json', ...args], {
      cwd,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    // npm audit exits non-zero whenever it finds anything; the report is on stdout.
    if (typeof error.stdout !== 'string' || !error.stdout.trim().startsWith('{')) throw error;
    output = error.stdout;
  }
  const report = JSON.parse(output);
  if (report.error || !report.vulnerabilities) {
    throw new Error(`npm audit failed: ${JSON.stringify(report.error ?? report)}`);
  }
  return report;
}

/** Audit of the base branch, or null when its lockfile is the one already audited. */
function baseReport(baseRef, lock, exec) {
  const git = (args) => exec('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  // --depth only on a CI checkout: it would cut the history of a full clone.
  const shallow = git(['rev-parse', '--is-shallow-repository']).trim() === 'true';
  git(['fetch', '--no-tags', ...(shallow ? ['--depth=1'] : []), 'origin', baseRef]);
  const baseLock = git(['show', 'FETCH_HEAD:package-lock.json']);
  if (baseLock === lock) return null;
  const directory = mkdtempSync(join(tmpdir(), 'audit-base-'));
  writeFileSync(join(directory, 'package.json'), git(['show', 'FETCH_HEAD:package.json']));
  writeFileSync(join(directory, 'package-lock.json'), baseLock);
  return auditReport(exec, ['--package-lock-only'], directory);
}

/** Splits the blocking advisories into those the change adds and those the base has. */
export function classify(current, { baseRef, lock, exec, exceptions, today }) {
  const blocking = blockingAdvisories(current, exceptions, today);
  if (blocking.length === 0) return { added: [], inherited: [] };
  try {
    if (!baseRef) throw new Error('AUDIT_BASE is not set');
    const report = baseReport(baseRef, lock, exec);
    if (report === null) return { added: [], inherited: blocking };
    const key = (item) => `${item.id} ${item.packageName}`;
    const known = new Set(blockingAdvisories(report, exceptions, today).map(key));
    return {
      added: blocking.filter((item) => !known.has(key(item))),
      inherited: blocking.filter((item) => known.has(key(item))),
    };
  } catch (error) {
    return { added: blocking, inherited: [], baseError: error.message };
  }
}

const describeItem = (item) => `${item.severity} ${item.id} in ${item.packageName} — ${item.title}`;

export function warningLine(item) {
  const text = `${describeItem(item)} (already in the base branch)`
    .replaceAll('%', '%25')
    .replaceAll('\r', '%0D')
    .replaceAll('\n', '%0A');
  return `::warning title=Vulnerability already in the base branch::${text}`;
}

/** Audit of the checkout in the working directory; throws when npm gives no report. */
export function currentReport() {
  return auditReport(execFileSync);
}

function main() {
  let report;
  try {
    report = currentReport();
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
  const today = new Date().toISOString().slice(0, 10);
  for (const entry of EXCEPTIONS) {
    const state = entry.until >= today ? `allowed until ${entry.until}` : `EXPIRED ${entry.until}`;
    console.log(`exception ${entry.id}: ${state} — ${entry.reason}`);
  }
  const { added, inherited, baseError } = classify(report, {
    baseRef: process.env.AUDIT_BASE,
    lock: readFileSync('package-lock.json', 'utf8'),
    exec: execFileSync,
    exceptions: EXCEPTIONS,
    today,
  });
  if (baseError) console.log(`base branch not audited, staying strict: ${baseError}`);
  for (const item of inherited) console.log(warningLine(item));
  if (added.length === 0) {
    console.log('audit gate: the change adds no high or critical advisory');
    return;
  }
  for (const item of added) console.error(describeItem(item));
  process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
