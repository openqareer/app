import { useEffect, useRef } from 'react';

/** Открытая форма получает фокус, после закрытия он возвращается на кнопку, что её открыла. */
export function useReturnFocus<T extends HTMLElement>(open: string | null) {
  const box = useRef<T>(null);
  const opener = useRef<string | null>(null);
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    if (open !== null) {
      opener.current = open;
      root.querySelector<HTMLElement>('form input, form textarea')?.focus();
      return;
    }
    if (opener.current === null) return;
    root.querySelector<HTMLElement>(`[data-opens="${opener.current}"]`)?.focus();
    opener.current = null;
  }, [open]);
  return box;
}
