/**
 * B910 — доски, найденные обходом сайтов компаний и взятые из чужих списков, владельца которых
 * проверили 22.12: на самой доске есть живые вакансии и название компании (или ссылка на её сайт).
 * `verifiedSiteBoards.json` держит `confirmed` [место, ключ компании, площадка, доска] и `refused`
 * [место, ключ, причина] по всем 2 311 таким доскам. Остальные пути допуска эти доски не берут: у
 * них нет `source_id`, а найдены они не в карточках FreeHire.
 */
import { atsBoardSourceId, type AtsProvider } from './atsBoardAdapters';
import verdicts from './verifiedSiteBoards.json';

export const SITE_BOARD_ROLLOUT_START_MS = Date.UTC(2026, 11, 24);
/** Общая рамка на новые доски в сутки; 23.12 её занимает UKG. */
export const SITE_BOARDS_PER_DAY = 1_000;

/** `perDay` из окружения может только замедлить выкатку, не ускорить. */
export function admittedSiteBoards(nowMs: number, perDay = SITE_BOARDS_PER_DAY): readonly (readonly string[])[] {
  const days = Math.floor((nowMs - SITE_BOARD_ROLLOUT_START_MS) / 86_400_000);
  const step = Math.min(perDay, SITE_BOARDS_PER_DAY);
  return days < 0 || step <= 0 ? [] : verdicts.confirmed.slice(0, (days + 1) * step);
}

/**
 * Совпасть должно всё проверенное: место, компания, площадка и доска. Переехавшее, отвязанное или
 * переписанное место не берётся — иначе запрос ушёл бы на адрес, который никто не проверял.
 */
export const SITE_BOARD_PLACEMENTS = `SELECT p.company_key, d.company_name, d.evidence AS company_evidence,
    d.careers_url, p.provider, p.slug, p.url, p.source_id
  FROM json_each(?) AS v
  CROSS JOIN company_placement p ON p.placement_id = json_extract(v.value, '$[0]')
    AND p.company_key = json_extract(v.value, '$[1]')
    AND p.provider = json_extract(v.value, '$[2]')
    AND p.slug = json_extract(v.value, '$[3]')
  CROSS JOIN company_directory d ON d.company_key = p.company_key
  WHERE p.type IN ('ats', 'ats_candidate') AND p.slug IS NOT NULL AND p.slug != ''
    AND d.status IN ('active', 'dormant') AND length(trim(d.company_name)) > 1`;

/** Выключенное администратором место без `source_id` общий фильтр выключенных ещё не видит. */
export const SITE_BOARD_NOT_SWITCHED_OFF = `
    AND NOT EXISTS (SELECT 1 FROM company_link_admin a WHERE a.placement_id = p.placement_id AND a.polled = 0)`;

/** Связывание позже пишет в место свой `source_id`; чужой означает, что доска уже занята. */
export function isOwnSourceId(provider: string, slug: string, sourceId: string | null): boolean {
  return !sourceId || sourceId === atsBoardSourceId(provider as AtsProvider, slug);
}

export const SITE_BOARD_FINGERPRINT = JSON.stringify([
  SITE_BOARD_PLACEMENTS,
  SITE_BOARD_NOT_SWITCHED_OFF,
  SITE_BOARD_ROLLOUT_START_MS,
  SITE_BOARDS_PER_DAY,
  verdicts.confirmed,
]);
