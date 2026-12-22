// B901: Vitest splits files by a hash of the path, so one shard ran 17 minutes
// while another ran 6. Here shards get equal measured time: heaviest file first,
// each into the lightest shard. Weights are seconds of the slow files from CI
// logs (the "✓ file (N tests) 1234ms" lines); a stale or missing entry only
// makes the split less even, never drops a file.
import { relative } from 'node:path';
import { BaseSequencer } from 'vitest/node';
import weights from './vitest-shard-weights.json' with { type: 'json' };

/** Import and environment time that every file costs on top of its tests. */
const FILE_OVERHEAD = 1;

const cost = (file, seconds) => (seconds[file] ?? 0) + FILE_OVERHEAD;

const heaviestFirst = (seconds) => (a, b) =>
  cost(b, seconds) - cost(a, seconds) || (a < b ? -1 : a > b ? 1 : 0);

export function assignShards(files, seconds, count) {
  const shards = Array.from({ length: count }, () => ({ total: 0, files: [] }));
  for (const file of [...files].sort(heaviestFirst(seconds))) {
    const lightest = shards.reduce((best, shard) => (shard.total < best.total ? shard : best));
    lightest.total += cost(file, seconds);
    lightest.files.push(file);
  }
  return shards.map((shard) => shard.files);
}

export default class BalancedSequencer extends BaseSequencer {
  path(spec) {
    return relative(this.ctx.config.root, spec.moduleId).replaceAll('\\', '/');
  }

  async shard(specs) {
    const { index, count } = this.ctx.config.shard;
    const own = new Set(
      assignShards(
        specs.map((s) => this.path(s)),
        weights,
        count,
      )[index - 1],
    );
    return specs.filter((spec) => own.has(this.path(spec)));
  }

  // The slow files start first, so none of them runs alone at the end.
  async sort(specs) {
    const order = heaviestFirst(weights);
    return [...specs].sort((a, b) => order(this.path(a), this.path(b)));
  }
}
