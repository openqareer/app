import type { UnifiedVacancy } from '../domain/unifiedVacancy';

/** Столько свободных хостов хватает на такт: мест семейству за такт меньше. */
const FREE_HOSTS_WANTED = 8;
/** Столько досок смотрится за такт: у каждой один короткий запрос очереди. */
const BOARDS_PEEKED = 24;

export interface SitePeek {
  readonly vacancy: UnifiedVacancy;
  readonly host: string;
}

export interface SiteRules {
  /** Следующая карточка доски из очереди. */
  readonly next: (sourceId: string) => Promise<UnifiedVacancy | undefined>;
  /** Хост страницы карточки; `undefined` — запроса не будет, и карточку уже закрыли. */
  readonly hostOf: (sourceId: string, vacancy: UnifiedVacancy) => string | undefined;
  /** Очередь доски пуста. */
  readonly empty: (sourceId: string) => void;
  /** Хост занят или на паузе: доска ждёт его, место ей не выдаётся. */
  readonly blocked: (sourceId: string, host: string) => boolean;
}

/**
 * B911: у сайта компании хост известен только по следующей карточке. Она берётся до раздачи мест,
 * иначе место доставалось доске, чей хост занят, и пропадало.
 */
export class SiteSeats {
  private peeked: ReadonlyMap<string, SitePeek> = new Map();

  /** `boards` — в порядке очереди. */
  async fill(boards: readonly string[], rules: SiteRules): Promise<void> {
    const peeked = new Map<string, SitePeek>();
    const hosts = new Set<string>();
    for (const sourceId of boards.slice(0, BOARDS_PEEKED)) {
      if (hosts.size >= FREE_HOSTS_WANTED) break;
      const vacancy = await rules.next(sourceId);
      if (!vacancy) {
        rules.empty(sourceId);
        continue;
      }
      const host = rules.hostOf(sourceId, vacancy);
      if (host === undefined || rules.blocked(sourceId, host)) continue;
      hosts.add(host);
      peeked.set(sourceId, { vacancy, host });
    }
    this.peeked = peeked;
  }

  of(sourceId: string): SitePeek | undefined {
    return this.peeked.get(sourceId);
  }
}
