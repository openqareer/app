/**
 * B878: каждое снятие проверкой идёт в журнал с видом проверки и ответом площадки —
 * без этого причину ложного снятия потом не доказать (iCIMS, декабрь 2026).
 */
export function logGoneEvidence(
  check: 'link_probe' | 'opened_check' | 'detail_text' | 'dead_card' | 'relist' | 'list_page',
  details: { id: string; url?: string; status?: number; verdict?: string; reason?: string },
): void {
  console.info(JSON.stringify({ event: 'vacancy_gone_evidence', check, ...details }));
}
