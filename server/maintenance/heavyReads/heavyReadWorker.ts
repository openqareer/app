/**
 * B649-3: entry of dist/heavy-read-worker.mjs. One job per thread, own
 * read-only connection, reply then exit.
 */
import { parentPort, workerData } from 'node:worker_threads';
import { setPermanentPagesPath } from '../../seo/permanentPagesFromFile';
import { runHeavyReadJob, type HeavyReadArgs, type HeavyReadJob } from './heavyReadJobs';

const { path, job, args, permanentPages } = workerData as {
  path: string;
  job: HeavyReadJob;
  args: HeavyReadArgs;
  permanentPages?: string;
};
if (permanentPages) setPermanentPagesPath(permanentPages);
try {
  parentPort?.postMessage({ result: await runHeavyReadJob(path, job, args) });
} catch (error: unknown) {
  parentPort?.postMessage(
    error instanceof Error
      ? { error: error.message, errorName: error.name }
      : { error: String(error) },
  );
}
