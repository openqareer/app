#!/usr/bin/env node
// The commit a PR run diffs against: where the checked-out merge ref left the base branch.
// The branch tip itself moves while the run waits for a runner, and then other people's
// commits land in the diff and select nearly the whole suite.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function diffBase(baseRef, { cwd = process.cwd(), env = process.env } = {}) {
  return execFileSync('git', ['merge-base', `origin/${baseRef}`, 'HEAD'], {
    cwd,
    env,
    encoding: 'utf8',
  }).trim();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(diffBase(process.argv[2]));
