import { useState } from 'react';

/** Лист отправки после первого открытия не снимается: он помнит, что отклик уже уходит. */
export function useOpened(open: boolean): boolean {
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  return open || opened;
}
