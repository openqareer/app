#!/usr/bin/env node
// CLI over ci-plan-lib.mjs; reads stdin, prints true or false.
//   gh api .../check-runs --jq '.check_runs[]' | node scripts/ci-plan.mjs covered <run id>
//   gh api .../pulls/N/files --jq '.[].filename' | node scripts/ci-plan.mjs b640
//   gh api .../compare/A...B --jq '.files[].filename' | node scripts/ci-plan.mjs content
//   node scripts/ci-plan.mjs content-tests <catalogs true|false>
//   git diff --name-only A B | node scripts/ci-plan.mjs affected <browser tests> [unit files]
import { readdirSync, readFileSync } from 'node:fs';
import {
  affectedParts,
  contentChange,
  contentTests,
  lightRunCovers,
  needsB640Specs,
} from './ci-plan-lib.mjs';

const [command, runId, unitFiles = '0'] = process.argv.slice(2);
const readLines = () => readFileSync(0, 'utf8').split('\n').filter(Boolean);
const testFiles = () =>
  ['src', 'server', 'shared', 'scripts']
    .flatMap((root) =>
      readdirSync(root, { recursive: true, encoding: 'utf8' }).map((file) => `${root}/${file}`),
    )
    .filter((file) => /\.test\.(ts|tsx|mjs)$/.test(file));

if (command === 'covered' && runId) {
  console.log(
    lightRunCovers(
      readLines().map((line) => JSON.parse(line)),
      runId,
    ),
  );
} else if (command === 'b640') {
  console.log(needsB640Specs(readLines()));
} else if (command === 'content') {
  const { content, catalogs } = contentChange(readLines());
  console.log(`content=${content}\ncatalogs=${catalogs}`);
} else if (command === 'affected' && /^\d+$/.test(runId) && /^\d+$/.test(unitFiles)) {
  const parts = affectedParts(readLines(), Number(runId), Number(unitFiles));
  console.log(`count=${parts.length}\nparts=${JSON.stringify(parts)}`);
} else if (command === 'content-tests') {
  const files = contentTests(testFiles(), runId === 'true', (file) => readFileSync(file, 'utf8'));
  console.log(files.join('\n'));
} else {
  console.error(
    'usage: ci-plan.mjs covered <run id> | b640 | content | content-tests <bool> | affected <n> [m]',
  );
  process.exit(2);
}
