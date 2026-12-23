import { errorDiagnostics } from '../observability/errorDiagnostics';

/**
 * B763: шаг догона записей пула без кластера. Окно за такт, шаг не
 * накладывается сам на себя, после законченного прохода — час покоя, после
 * остановки обслуживания — ничего.
 */
/**
 * B761 09.12: окно 250 и 25 сведений за такт — на проде шаг держал цикл в среднем 151 мс,
 * до 5,7 с; такт каждые 2 с, а не 19 с, поэтому проход не замедляется.
 * Прежнее обоснование окна 1 000:
 * Окно осмотра за такт. Такт на проде идёт раз в ~19 с, а не в 2 с: при 300 строках проход
 * 2,2 млн строк занимал ~40 ч. Осмотр дешёвый (ключи членства), дорого сведение — его
 * ограничивает `UNCLUSTERED_CATCH_UP_MAX_CLUSTERED`; при 1 000 проход ≈ 12 ч.
 */
export const UNCLUSTERED_CATCH_UP_CHUNK = 250;
/** B763 23.11: не больше 25 сведений за такт (было 100) — одно сведение тянет поиск по компании и названию. */
export const UNCLUSTERED_CATCH_UP_MAX_CLUSTERED = 25;
const UNCLUSTERED_CATCH_UP_REST_MS = 60 * 60 * 1_000;

export interface UnclusteredCatchUpResult {
  readonly inspected: number;
  readonly clustered: number;
  readonly passFinished: boolean;
}

export type RunUnclusteredCatchUp = (
  chunk?: number,
  maxClustered?: number,
) => Promise<UnclusteredCatchUpResult>;

interface CatchUpLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

/**
 * Разбор JSON кладёт в текст ошибки кусок разбираемой строки, а это данные вакансии: от первой
 * кавычки до последней (или до конца) всё заменяется.
 */
const QUOTED = /["'`](?:.*["'`]|.*)/su;
/** Кадр стека кончается позицией в файле; строки текста ошибки, начатые с «at», сюда не проходят. */
const STACK_FRAME = /:\d+:\d+\)?$/u;

/** B752: одно имя ошибки не называло причину сбоя догона на проде. */
function failureFields(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { errorName: 'UnknownError' };
  const { code, errcode } = error as Error & { code?: unknown; errcode?: unknown };
  const { errorMessage, errorStack } = errorDiagnostics(error);
  return {
    errorName: error.name,
    errorMessage: errorMessage?.replace(QUOTED, '…'),
    errorStack: errorStack?.filter((frame) => STACK_FRAME.test(frame)),
    ...(typeof code === 'string' ? { errorCode: code } : {}),
    ...(typeof errcode === 'number' ? { sqliteCode: errcode } : {}),
  };
}

export class UnclusteredCatchUp {
  private restUntil = 0;
  private inFlight = false;

  constructor(
    private readonly engine: { readonly runUnclusteredCatchUpStep?: RunUnclusteredCatchUp },
    private readonly log: CatchUpLog,
    private readonly now: () => number,
    private readonly stopped: () => boolean,
  ) {}

  async run(): Promise<void> {
    const { engine, log } = this;
    if (!engine.runUnclusteredCatchUpStep || this.stopped() || this.inFlight) return;
    if (this.now() < this.restUntil) return;
    this.inFlight = true;
    try {
      const result = await engine.runUnclusteredCatchUpStep(
        UNCLUSTERED_CATCH_UP_CHUNK,
        UNCLUSTERED_CATCH_UP_MAX_CLUSTERED,
      );
      if (result.clustered > 0) log.info({ ...result }, 'vacancy-unclustered-catch-up-tick');
      if (result.passFinished) this.restUntil = this.now() + UNCLUSTERED_CATCH_UP_REST_MS;
    } catch (error: unknown) {
      log.error(failureFields(error), 'vacancy-unclustered-catch-up-failed');
    } finally {
      this.inFlight = false;
    }
  }
}
