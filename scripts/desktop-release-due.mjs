#!/usr/bin/env node
// B901: расписание «Desktop release» за 22.12 не сработало ни разу, поэтому выпуск после выкатки
// запускает и сама выкатка — не чаще раза в два часа и только если менялось приложение.
//   node scripts/desktop-release-due.mjs   (JSON {publishedAt, changedFiles, runs} на stdin;
//   «start …» или «skip …»)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const MIN_INTERVAL_MS = 2 * 3_600_000;
/** GitHub compare отдаёт не больше 300 файлов: список такой длины мог быть обрезан. */
const COMPARE_FILE_LIMIT = 300;

/** Значение `APP_PATHS` из `desktop-release.yml` — единственный список того, что входит в приложение. */
export function appPathsOf(workflow) {
  const block = /^ {2}APP_PATHS: >-\n((?: {4}.*\n)+)/m.exec(workflow)?.[1];
  if (!block) throw new Error('APP_PATHS not found in desktop-release.yml');
  return block.split(/\s+/).filter(Boolean);
}

const touches = (files, paths) =>
  files.some((file) => paths.some((entry) => file === entry || file.startsWith(`${entry}/`)));

/**
 * publishedAt — `pub_date` опубликованного выпуска; changedFiles — файлы с его коммита (null, если
 * сравнить не вышло); runs — последние запуски выпуска без PR: [{ createdAt, status }].
 */
export function decideRelease({ now, publishedAt, changedFiles, appPaths, runs }) {
  const published = Date.parse(publishedAt);
  if (!Number.isFinite(published)) return { start: false, reason: 'время выпуска неизвестно' };
  if (now - published < MIN_INTERVAL_MS)
    return { start: false, reason: 'прошлый выпуск моложе двух часов' };
  if (runs.some((run) => run.status !== 'completed'))
    return { start: false, reason: 'выпуск уже идёт' };
  // Упавшая сборка оставляет выпуск старым: без этого её перезапускала бы каждая выкатка.
  if (runs.some((run) => now - Date.parse(run.createdAt) < MIN_INTERVAL_MS))
    return { start: false, reason: 'выпуск запускался меньше двух часов назад' };
  const known = Array.isArray(changedFiles) && changedFiles.length < COMPARE_FILE_LIMIT;
  if (known && !touches(changedFiles, appPaths))
    return { start: false, reason: 'приложение не менялось' };
  return { start: true, reason: 'приложение менялось после прошлого выпуска' };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const workflow = new URL('../.github/workflows/desktop-release.yml', import.meta.url);
  const decision = decideRelease({
    ...JSON.parse(readFileSync(0, 'utf8')),
    now: Date.now(),
    appPaths: appPathsOf(readFileSync(workflow, 'utf8')),
  });
  console.log(`${decision.start ? 'start' : 'skip'} ${decision.reason}`);
}
