import { isSilentResponse } from '../../../../../shared/silentResponses';
import type { ApplicationView } from '../../../applications/applicationsApi';
import type { TodayQueueItem } from '../../../today/todayApi';

/** B942: крестик на карточках «Сегодня» и строка-сводка вместо напоминаний по компаниям. */

export interface SilentSummary {
  /** Без ответа дольше двух недель: их можно убрать в архив разом. */
  readonly silent: number;
  /** Кому пора напомнить о себе. */
  readonly remind: readonly ApplicationView[];
  /** Ключ скрытия: меняется вместе с составом откликов. */
  readonly key: string;
}

function fingerprint(ids: readonly string[]): string {
  let hash = 5381;
  for (const char of [...ids].sort().join()) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return hash.toString(36);
}

export function silentSummary(
  items: readonly ApplicationView[],
  queue: readonly TodayQueueItem[] = [],
): SilentSummary | null {
  // Компании, которая уже ответила, напоминать незачем (B942).
  const replied = new Set(queue.filter((item) => item.reply).map((item) => item.applicationId));
  const silent = items.filter((item) => isSilentResponse(item));
  const remind = items.filter(
    (item) =>
      (item.stage === 'applied' || item.stage === 'responded') &&
      !item.nearestInterview &&
      !replied.has(item.id) &&
      (item.followUp?.urgency === 'due' || item.followUp?.urgency === 'overdue'),
  );
  if (silent.length === 0 && remind.length === 0) return null;
  const ids = [...silent, ...remind].map((item) => item.id);
  return { silent: silent.length, remind, key: `silent:${fingerprint(ids)}` };
}

/** Напоминания о молчащей компании уходят в сводную строку; после интервью дело остаётся. */
export function isCompanyReminder(item: TodayQueueItem): boolean {
  return item.kind === 'follow_up' && !item.afterInterview;
}

/** Ключ карточки называет событие: перенесённое интервью или новый этап — новая карточка. */
export function queueCardKey(item: TodayQueueItem, items: readonly ApplicationView[]): string {
  const id = item.applicationId ?? item.clusterId ?? item.draftId ?? item.title;
  const stageAt = items.find((entry) => entry.id === item.applicationId)?.stageChangedAt;
  const parts = [item.kind, id, item.material, item.dueAt, stageAt];
  // Ключ прежних карточек не меняется: скрытые крестиком остаются скрытыми.
  if (item.reply) parts.push(item.repliedAt);
  return parts.map((part) => part ?? '').join(':');
}

export function applicationCardKey(
  kind: 'offer' | 'debrief',
  id: string,
  items: readonly ApplicationView[],
): string {
  return `${kind}:${id}:${items.find((entry) => entry.id === id)?.stageChangedAt ?? ''}`;
}
