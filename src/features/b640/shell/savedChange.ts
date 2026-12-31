/**
 * Закладка поставлена или снята: число вкладки «Сохранённые» сдвигается сразу. Передаём сдвиг,
 * а не размер: экраны держат только первые 100 откликов, полный счёт знает лишь сама вкладка.
 */
const listeners = new Set<(change: number) => void>();

export function noteSavedChange(change: number): void {
  if (change !== 0) listeners.forEach((listener) => listener(change));
}

export function onSavedChange(listener: (change: number) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
