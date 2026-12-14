import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_RETRIES, decideRetry } from './desktop-retry.mjs';

const noRunner = { name: 'Build macOS (universal)', conclusion: 'cancelled', steps: [] };
const built = {
  name: 'Build Windows (x64)',
  conclusion: 'success',
  steps: [{ conclusion: 'success' }],
};
const run = (over = {}) => ({ attempt: 0, newerRuns: 0, jobs: [noRunner, built], ...over });

describe('desktop-retry (B851)', () => {
  it('раннер не выдан (job отменён без единого шага) — новый запуск, не больше двух раз', () => {
    expect(decideRetry(run()).retry).toBe(true);
    expect(decideRetry(run({ attempt: MAX_RETRIES - 1 })).retry).toBe(true);
    expect(decideRetry(run({ attempt: MAX_RETRIES })).retry).toBe(false);
  });

  // Новый запуск вытеснил бы ожидающий более новый: в группе concurrency ждёт только один.
  it('есть запуск новее — не повторяется', () => {
    expect(decideRetry(run({ newerRuns: 1 })).retry).toBe(false);
  });

  it('отмена посреди шагов и упавшая сборка — без повтора', () => {
    const midway = { ...noRunner, steps: [{ conclusion: 'success' }, { conclusion: 'cancelled' }] };
    expect(decideRetry(run({ jobs: [midway, built] })).retry).toBe(false);
    const failed = { ...built, conclusion: 'failure' };
    expect(decideRetry(run({ jobs: [noRunner, failed] })).retry).toBe(false);
  });

  it('всё собралось — повторять нечего', () => {
    expect(decideRetry(run({ jobs: [built] })).retry).toBe(false);
  });
});

describe('desktop-release.yml', () => {
  const workflow = readFileSync(
    new URL('../.github/workflows/desktop-release.yml', import.meta.url),
    'utf8',
  );
  const job = workflow.slice(workflow.indexOf('\n  retry:'));

  // Выпуски запускает деплой с GITHUB_TOKEN: события workflow_run для них нет, повтор —
  // только из самого запуска; отменённый человеком запуск не повторяется.
  it('повтор — job внутри выпуска, не для отменённого запуска и не для PR', () => {
    expect(job).toContain('!cancelled()');
    expect(job).toContain("github.event_name != 'pull_request'");
    expect(job).toContain('actions: write');
    expect(job).toContain('gh workflow run desktop-release.yml');
    expect(job).toContain('-f attempt=');
  });

  it('PR, меняющий загрузку sing-box, собирает оба клиента', () => {
    expect(workflow).toContain("      - 'scripts/download-sing-box-sidecars.sh'");
  });
});
