/**
 * Неспрошенные доски идут в случайном порядке, своём у каждого процесса. По порядку списка круг
 * после перезапуска начинался с одних и тех же: 22.12 места Oracle забирали старые списки с уже
 * закрытыми вакансиями, 17 тыс. номеров за час без единого текста, а 2 604 новые доски ждали.
 */
export class StartRanks {
  private readonly ranks = new Map<string, number>();

  constructor(private readonly random: () => number) {}

  /** Место неспрошенной доски в первом круге процесса; всегда раньше любого срока. */
  of(sourceId: string): number {
    const known = this.ranks.get(sourceId);
    if (known !== undefined) return known;
    const rank = -1 - this.random();
    this.ranks.set(sourceId, rank);
    return rank;
  }
}
