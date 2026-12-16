/**
 * B878: доски, заведённые дважды с разным регистром имени. Список — пары
 * [двойник, остающийся] с прода 16.12: по 20 вакансий одной половины нашлись у
 * другой с теми же id и адресами. Только oracle, ashby, ukg, dayforce.
 *
 * Двойника не опрашивают, но он остаётся в реестре, а его строки — в пуле:
 * удалить или снять их значило бы закрыть людям открытые вакансии.
 */
import pairs from './caseTwinBoards.json';

const KEPT_BY_TWIN: ReadonlyMap<string, string> = new Map(
  pairs.map(([twin, kept]) => [twin!, kept!]),
);
const TWIN_BY_KEPT: ReadonlyMap<string, string> = new Map(
  pairs.map(([twin, kept]) => [kept!, twin!]),
);

export function isCaseTwin(sourceId: string): boolean {
  return KEPT_BY_TWIN.has(sourceId);
}

/** Выключает двойника пары, в которую входит `sourceId`, если остающийся в реестре. */
export function silenceCaseTwin<T extends { enabled: boolean }>(
  sources: ReadonlyMap<string, T>,
  sourceId: string,
): void {
  const twinId = isCaseTwin(sourceId) ? sourceId : TWIN_BY_KEPT.get(sourceId);
  const twin = twinId ? sources.get(twinId) : undefined;
  if (twin && sources.has(KEPT_BY_TWIN.get(twinId!)!)) twin.enabled = false;
}
