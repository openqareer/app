import type { FastifyInstance } from 'fastify';
import type { CandidateStore } from '../data/candidateStore';
import { labelledTimer } from '../observability/backgroundSteps';
import type { ProfilePackageComposer } from '../providers/profilePackageComposer';
import { resumeAbandonedPackages } from './profilePackageRun';

/** Старый слот отдаёт сборку при остановке: новый замечает её за один такт. */
const RECOVERY_EVERY_MS = 5_000;

const log = (event: Readonly<Record<string, unknown>>): void => console.warn(JSON.stringify(event));
const failed = (error: unknown): void =>
  log({
    event: 'profile-package-recovery-failed',
    reason: error instanceof Error ? error.name : 'unknown',
  });

/** Первым делом при остановке: остальное закрытие ждёт открытые запросы. Повтор безвреден. */
export function handOverPackages(store: Pick<CandidateStore, 'profilePackages'>): void {
  try {
    store.profilePackages.handOver();
  } catch (error) {
    failed(error);
  }
}

/**
 * Прод 23.12: выкат через полминуты после рассказа остановил слот вместе со сборкой, и кандидат пять
 * минут смотрел на «Готовлю правки». Теперь сборку заканчивает тот сервер, который остался.
 */
export function registerPackageRecovery(
  app: FastifyInstance,
  deps: {
    readonly candidateStore: CandidateStore;
    readonly profilePackageComposer?: ProfilePackageComposer;
  },
): void {
  const { candidateStore: store, profilePackageComposer: composer } = deps;
  if (!composer) return;
  const timer = setInterval(
    labelledTimer(
      'profile-package-recovery',
      () => {
        for (const run of resumeAbandonedPackages({ store, composer, log })) run.catch(failed);
      },
      failed,
    ),
    RECOVERY_EVERY_MS,
  );
  timer.unref();
  app.addHook('preClose', async () => {
    clearInterval(timer);
    handOverPackages(store);
  });
}
