import type { VacancyLink } from './vacancyPoolStore';

/**
 * B886: 2 586 списков Oracle, iCIMS и Jobvite заведены дважды: старым читателем (`src-fh-…`) и
 * новой доской ATS (`ats-…`). Замер 22.12: у 818 из 1 085 списков Oracle, у 810 из 907 iCIMS и у
 * 496 из 594 Jobvite новая доска есть, id вакансий совпадают. Второй раз такой список не читается:
 * его записи подтверждает и закрывает чтение доски. Без доски список идёт в общую очередь.
 */
const OLD_LIST = /^src-fh-(oracle|icims|jobvite)-(.+)$/;
const BOARD = /^ats-(oracle|icims|jobvite)-(.+)$/;

/** Старый читатель писал хост и раздел Oracle через дефис: `cx_1` стало `cx-1`. */
function keyOf(match: RegExpExecArray): string {
  const [, provider, rest] = match;
  const slug = rest!.toLowerCase();
  return `${provider}:${provider === 'oracle' ? slug.replace(/[^a-z0-9]+/g, '-') : slug}`;
}

interface TwinState {
  readonly enabled: boolean;
  readonly lastStatus?: string;
}

export class OldListTwins {
  private readonly oldLists = new Map<string, readonly string[]>();
  private readonly boards = new Map<string, readonly string[]>();

  constructor(sourceIds: Iterable<string>) {
    for (const id of sourceIds) this.add(id);
  }

  add(sourceId: string): void {
    const old = OLD_LIST.exec(sourceId);
    const match = old ?? BOARD.exec(sourceId);
    if (!match) return;
    const side = old ? this.oldLists : this.boards;
    const key = keyOf(match);
    side.set(key, [...new Set([...(side.get(key) ?? []), sourceId])]);
  }

  /** У старого списка есть доска, в каком бы состоянии она ни была. */
  hasBoard(sourceId: string): boolean {
    const match = OLD_LIST.exec(sourceId);
    return match ? this.boards.has(keyOf(match)) : false;
  }

  /** Доска есть, включена и не падает. Падает — старый список читается сам, иначе он снова встанет. */
  isReadByBoard(sourceId: string, sources: ReadonlyMap<string, TwinState>): boolean {
    const match = OLD_LIST.exec(sourceId);
    if (!match) return false;
    return (this.boards.get(keyOf(match)) ?? []).some((id) => {
      const board = sources.get(id);
      return board?.enabled === true && board.lastStatus !== 'error';
    });
  }

  oldListsOf(boardId: string): readonly string[] {
    const match = BOARD.exec(boardId);
    return match ? (this.oldLists.get(keyOf(match)) ?? []) : [];
  }
}

/**
 * Закрывать по доске можно только Oracle: 22.12 из 32 вакансий, которых доска не показала, у
 * работодателя закрыта 31. Доска Jobvite показывает не весь список (3 из 14 пропавших открыты), у
 * iCIMS с 17.12 не находится домен. Их неподтверждённые записи проверит обход ссылок.
 */
const CLOSES_BY_ABSENCE = 'ats-oracle-';

/**
 * Снимать ли ушедшие. Чтение, где не нашлась половина старого списка, скорее чужое или обрезанное,
 * чем массовое закрытие: оно только подтверждает.
 */
export function closesOldList(boardId: string, seen: number, gone: number): boolean {
  return boardId.startsWith(CLOSES_BY_ABSENCE) && gone <= seen;
}

/** Делит открытые записи старого списка на показанные доской и ушедшие. */
export function splitOldList(
  oldId: string,
  links: readonly VacancyLink[],
  boardId: string,
  listedIds: Iterable<string>,
): { seen: VacancyLink[]; gone: VacancyLink[] } {
  // Id записи — id источника, разделитель и номер вакансии на площадке.
  const listed = new Set(Array.from(listedIds, (id) => id.slice(boardId.length + 1)));
  const isListed = ({ id }: VacancyLink): boolean => listed.has(id.slice(oldId.length + 1));
  return { seen: links.filter(isListed), gone: links.filter((link) => !isListed(link)) };
}
