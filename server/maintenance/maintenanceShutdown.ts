/**
 * Остановка процесса обслуживания (B759). Порядок: таймеры, отмена обхода
 * (обход hh сохраняет курсор по прочитанному и выходит), остановка волн, и
 * только потом ожидание стартового прохода и закрытие баз.
 *
 * Код выхода всегда 0: SIGTERM — штатная остановка. Если волна не уложилась
 * в срок, базы не закрываются (её запись ещё может вернуться), процесс просто
 * выходит — SQLite откатит незавершённую транзакцию сам. Выход не ждёт потоки
 * (`leaveProcess`), поэтому занятые чтением названы в последней строке.
 */
export interface MaintenanceShutdownDeps {
  /** Обещание, если заданию есть что дописать в базу: до него базы не закрываются (B995). */
  readonly stopTimers: () => unknown;
  readonly abortCollection: () => void;
  readonly stopWorker: () => Promise<{ waveFinished: boolean }>;
  /** Стартовый проход (чтение пула), если он ещё идёт. */
  readonly startup: Promise<unknown> | undefined;
  readonly closeStores: () => void;
  /** Чтения в потоках, ещё занятые запросом. */
  readonly busyReads: () => readonly string[];
  readonly log: {
    info(payload: Record<string, unknown>, message: string): void;
    error(payload: Record<string, unknown>, message: string): void;
  };
  readonly exit: (code: number) => void;
}

export async function shutdownMaintenance(
  signal: string,
  deps: MaintenanceShutdownDeps,
): Promise<void> {
  const timersStopped = Promise.resolve(deps.stopTimers()).catch(() => undefined);
  deps.log.info({ signal }, 'maintenance-shutdown-started');
  deps.abortCollection();
  // B756: обработчик — сразу; отказ остановки волн, пока ждём стартовый проход, иначе
  // становился необработанным и давал exit 1. Неудача остановки = волна не уложилась.
  const stopping = deps.stopWorker().catch(() => ({ waveFinished: false }));
  await deps.startup?.catch(() => undefined);
  const { waveFinished } = await stopping;
  await timersStopped;
  if (!waveFinished) {
    deps.log.error({ signal, busyReads: deps.busyReads() }, 'maintenance-shutdown-wave-abandoned');
    deps.exit(0);
    return;
  }
  deps.closeStores();
  const busyReads = deps.busyReads();
  deps.log.info({ signal, waveFinished, busyReads }, 'maintenance-shutdown-finished');
  deps.exit(0);
}
