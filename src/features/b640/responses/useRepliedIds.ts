import { useState } from 'react';
import type { ListedResponse } from './model/responseList';

/** Отклики с непрочитанным ответом за этот заход: открытая строка не уезжает после прочтения. */
export function useRepliedIds(items: readonly ListedResponse[]): ReadonlySet<string> {
  const [replied, setReplied] = useState<ReadonlySet<string>>(() => new Set());
  const arrived = items.filter((item) => item.row.newMessage !== null && !replied.has(item.row.id));
  if (arrived.length > 0) {
    setReplied(new Set([...replied, ...arrived.map((item) => item.row.id)]));
  }
  return replied;
}
