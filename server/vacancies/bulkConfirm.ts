import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { asksToWait, type WorkdayDetailFetch, type WorkdayDetailResponse } from './detailFetch';
import type { DetailTextSource } from './detailTextSources';
import { NETWORK_REASONS, reasonForError } from './textFillFailures';

/** Что ответил одиночный запрос о карточке, которой не было в пачке. */
export type Verdict = 'closed' | 'open' | 'unknown';

/** Сколько проверено за такт и чем кончилось; `held` — закрытые, снять которые не решились. */
export interface ConfirmReport {
  readonly checked: number;
  readonly closed: number;
  readonly open: number;
  readonly unknown: number;
  readonly held: number;
}

export const NOTHING_CONFIRMED: ConfirmReport = {
  checked: 0,
  closed: 0,
  open: 0,
  unknown: 0,
  held: 0,
};

export function addConfirmed(
  total: ConfirmReport,
  confirmed: readonly Confirmed[],
  held: number,
): ConfirmReport {
  const count = (verdict: Verdict) => confirmed.filter((card) => card.verdict === verdict).length;
  return {
    checked: total.checked + confirmed.length,
    closed: total.closed + count('closed'),
    open: total.open + count('open'),
    unknown: total.unknown + count('unknown'),
    held: total.held + held,
  };
}

export interface Confirmed {
  readonly vacancy: UnifiedVacancy;
  readonly verdict: Verdict;
  readonly url: string;
  readonly status: number;
  readonly text: string;
}

export interface Confirmation {
  readonly confirmed: readonly Confirmed[];
  /** Хост попросил паузу или сеть упала: эти карточки ждут следующего раза. */
  readonly rest: readonly UnifiedVacancy[];
  readonly stopped?: 'throttled' | 'offline';
}

export interface ConfirmRequest {
  readonly sourceId: string;
  readonly source: DetailTextSource;
  readonly cards: readonly UnifiedVacancy[];
  readonly fetchDetail: WorkdayDetailFetch;
  /** Та же пауза, что между карточками одной доски. */
  readonly pause: () => Promise<void>;
}

/** Спрашивает карточки по одной. Ничего не пишет: решение о пуле принимает вызвавший. */
export async function confirmCards(request: ConfirmRequest): Promise<Confirmation> {
  const { sourceId, source, cards, fetchDetail, pause } = request;
  const confirmed: Confirmed[] = [];
  for (let index = 0; index < cards.length; index += 1) {
    const vacancy = cards[index]!;
    const url = source.detailUrl(sourceId, vacancy);
    if (!url) {
      confirmed.push({ vacancy, verdict: 'unknown', url: '', status: 0, text: '' });
      continue;
    }
    await pause();
    let response: WorkdayDetailResponse;
    try {
      // Тело нужно целиком: вердикт читает не только текст.
      response = await fetchDetail(url, source.format);
    } catch (error: unknown) {
      if (NETWORK_REASONS.has(reasonForError(error))) {
        // Не ответившая — в конец: иначе вечный таймаут одной держал бы проверку остальных.
        return { confirmed, rest: [...cards.slice(index + 1), vacancy], stopped: 'offline' };
      }
      confirmed.push({ vacancy, verdict: 'unknown', url, status: 0, text: '' });
      continue;
    }
    if (asksToWait(response, source.backoffOn403 === true)) {
      return { confirmed, rest: cards.slice(index), stopped: 'throttled' };
    }
    const verdict = response.status === 200 ? source.bulk!.verdict!(response.payload) : 'unknown';
    const text = verdict === 'open' ? source.readText(response.payload) : '';
    confirmed.push({ vacancy, verdict, url, status: response.status, text });
  }
  return { confirmed, rest: [] };
}
