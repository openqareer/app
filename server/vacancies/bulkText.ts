import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { BulkDetail, DetailFormat } from './detailTextSources';
import { reasonForError, reasonForStatus, type FailureReason } from './textFillFailures';
import { asksToWait, type WorkdayDetailFetch } from './detailFetch';

/** Столько пропавших номеров площадки помнятся до одиночной проверки; лишние придут пачкой снова. */
const CONFIRM_MAX = 200;

/**
 * B891: что осталось спросить у площадки со списочным запросом. `pending` — половины упавших
 * пачек, `confirm` — номера, которых не было в ответе: закрыть их может только одиночный запрос.
 */
export class BulkQueue {
  private readonly pending = new Map<string, readonly (readonly UnifiedVacancy[])[]>();
  private readonly confirm = new Map<string, readonly UnifiedVacancy[]>();

  /** Пачка упала: обе половины — отдельными запросами, попытка никому не засчитана. */
  split(sourceId: string, cards: readonly UnifiedVacancy[]): void {
    const middle = Math.ceil(cards.length / 2);
    const halves = [cards.slice(0, middle), cards.slice(middle)].filter((half) => half.length > 0);
    this.pending.set(sourceId, [...halves, ...(this.pending.get(sourceId) ?? [])]);
  }

  /** Та же пачка позже: площадка просила паузу. */
  retry(sourceId: string, cards: readonly UnifiedVacancy[]): void {
    this.pending.set(sourceId, [cards, ...(this.pending.get(sourceId) ?? [])]);
  }

  nextPending(sourceId: string): readonly UnifiedVacancy[] | undefined {
    const [head, ...rest] = this.pending.get(sourceId) ?? [];
    if (rest.length > 0) this.pending.set(sourceId, rest);
    else this.pending.delete(sourceId);
    return head;
  }

  awaitConfirm(sourceId: string, card: UnifiedVacancy): void {
    const now = this.confirm.get(sourceId) ?? [];
    if (now.length < CONFIRM_MAX) this.confirm.set(sourceId, [...now, card]);
  }

  /** Их не берут в новую пачку. */
  awaiting(sourceId: string): string[] {
    return (this.confirm.get(sourceId) ?? []).map((card) => card.id);
  }

  /** Первые `count` пропавших — на проверку одиночными запросами. */
  takeConfirm(sourceId: string, count: number): readonly UnifiedVacancy[] {
    if (count <= 0) return [];
    const now = this.confirm.get(sourceId) ?? [];
    if (now.length > count) this.confirm.set(sourceId, now.slice(count));
    else this.confirm.delete(sourceId);
    return now.slice(0, count);
  }

  nextConfirm(sourceId: string): UnifiedVacancy | undefined {
    const [head, ...rest] = this.confirm.get(sourceId) ?? [];
    if (rest.length > 0) this.confirm.set(sourceId, rest);
    else this.confirm.delete(sourceId);
    return head;
  }
}

export interface BulkCard {
  readonly vacancy: UnifiedVacancy;
  readonly base: string;
  readonly id: string;
}

export type BulkAnswer =
  | {
      readonly kind: 'answer';
      readonly texts: ReadonlyMap<string, () => string>;
      readonly truncated: boolean;
    }
  | { readonly kind: 'failed'; readonly reason: FailureReason }
  | { readonly kind: 'throttled'; readonly challenged: boolean };

export async function askBulk(
  bulk: BulkDetail,
  cards: readonly BulkCard[],
  format: DetailFormat,
  backoffOn403: boolean,
  fetchDetail: WorkdayDetailFetch,
): Promise<BulkAnswer> {
  const url = bulk.url(
    cards[0]!.base,
    cards.map((card) => card.id),
  );
  try {
    const response = await fetchDetail(url, format);
    if (asksToWait(response, backoffOn403)) {
      return { kind: 'throttled', challenged: response.challenged === true };
    }
    if (response.status !== 200)
      return { kind: 'failed', reason: reasonForStatus(response.status) };
    const read = bulk.read(response.payload);
    return read ? { kind: 'answer', ...read } : { kind: 'failed', reason: 'bad_body' };
  } catch (error: unknown) {
    return { kind: 'failed', reason: reasonForError(error) };
  }
}
