import type { PageEvidence } from './pageGoneTrust';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { SeriesFetch } from './cardSeries';
import type { WorkdayDetailFetch } from './detailFetch';
import type { HostChallengePauses } from './hostChallengePause';

/** Ровно то, что шагу нужно от хранилища пула. */
export interface WorkdayDescriptionPool {
  loadVacanciesWithoutFullText(
    sourceId: string,
    limit: number,
    excludeIds: readonly string[],
  ): UnifiedVacancy[] | Promise<UnifiedVacancy[]>;
  mergeSourceSlice(sourceId: string, vacancies: readonly UnifiedVacancy[]): unknown;
  markExpired(vacancyIds: readonly string[], atIso: string): number;
  /**
   * B891: площадки с карточкой из подборки или открытой человеком; их читают всегда. `sinceMs` —
   * только запрошенные не раньше этого времени.
   */
  sourcesWithPriority?(sinceMs?: number): readonly string[];
  /** B886: площадка ответила на эти карточки окончательно; первыми они больше не идут. */
  prioritySettled?(vacancyIds: readonly string[]): void;
  /** B886: площадки, у которых есть записи в очереди на текст; без метода обходятся все подряд. */
  sourcesNeedingText?(): ReadonlySet<string> | Promise<ReadonlySet<string>>;
  /** B901: есть ли у площадки записи в очереди; разбуженная попадает в список, не дожидаясь чтения. */
  hasTextNeed?(sourceId: string): boolean;
  /** B891: ворота дозаполнения для журнала; без них журнал молчит о причине простоя. */
  textFillGateState?(): {
    open: boolean;
    wal: boolean;
    room: boolean;
    walMb: number;
    moving?: boolean;
  };
  /** B891: текст записан; скрытая «без текста» карточка возвращается в каталог. */
  textArrived?(vacancyId: string): void;
  /** B886: описания нет на самой площадке; карточка уходит из очереди и после перезапуска. */
  textAbsent?(vacancies: readonly UnifiedVacancy[]): void;
  /** B974: прочитанная страница оказалась списком; `true` — запись надо закрыть. */
  listPage?(page: { readonly id: string; readonly url: string }): boolean;
}

export interface TextBackfillOptions {
  pool: WorkdayDescriptionPool;
  sourceIds: () => readonly string[];
  fetchDetail?: WorkdayDetailFetch;
  /** B886: несколько карточек одной доски за одно место; без него карточки идут по одной. */
  fetchSeries?: SeriesFetch;
  sleep?: (ms: number) => Promise<void>;
  perSource?: number;
  maxAttempts?: number;
  delayMs?: number;
  now?: () => number;
  random?: () => number;
  /** Часы бюджета обхода, мс. */
  elapsed?: () => number;
  defaultIntervalMs?: number;
  /** B891: есть ли на диске место под дозаполнение; без места такт никого не спрашивает. */
  hasRoom?: () => boolean;
  /** B891: массовое дозаполнение семейств досок включено (флаг); без него — только открытые карточки. */
  massFill?: () => boolean;
  /** B891: сколько досок семейства за такт; без него — число из читалки (`family.perTick`). */
  familyPerTick?: number;
  /** B891: сколько номеров в списочном запросе; без числа — по одной карточке на запрос. */
  bulkSize?: number;
  /** B911: сколько пропавших из списка карточек проверить одиночными запросами за ход доски. */
  confirmPerTurn?: number;
  /** B891: самая долгая стоянка цикла событий за последние секунды (уже снятое значение монитора). */
  loopStallMs?: () => number;
  /**
   * B886: сколько досок семейств может быть в работе сразу — от запроса до записи. Пока основной
   * процесс стоит, готовые ответы копятся в пределах этого числа, новых запросов нет.
   */
  maxInFlight?: number;
  /** B878: кому сообщать об открытой странице и можно ли принять «снята». */
  evidence?: PageEvidence;
  /** B886: паузы хостов после проверки Cloudflare; без них пауза живёт до перезапуска. */
  hostPauses?: HostChallengePauses;
  /** B886: адрес доски: по нему узнаётся узел площадки, общий для многих досок. */
  boardUrl?: (sourceId: string) => string | undefined;
}
