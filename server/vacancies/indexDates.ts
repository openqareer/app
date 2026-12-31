/**
 * B911: запись переписывают и из того, что уже лежит в пуле (дочитка текста, навыков), а дата
 * внутри неё старше отметки «видели». Старый снимок не возвращает назад ни «видели», ни свежесть:
 * иначе уборка «не видели неделю» снимает открытые вакансии.
 */
export function keepingNewerDates(seen: string, fresh: string): string {
  return `observed_ms = max(coalesce(observed_ms, ${seen}), coalesce(${seen}, observed_ms)),
         published_ms = CASE WHEN ${seen} < observed_ms
           THEN max(coalesce(published_ms, ${fresh}), coalesce(${fresh}, published_ms))
           ELSE ${fresh} END`;
}

/** Свежесть смыслового индекса берётся из индекса пула, записанного перед ним (`?2` — без него). */
export const INDEX_FRESHNESS =
  'coalesce((SELECT published_ms FROM vacancy_pool_index WHERE id = ?1), ?2)';
