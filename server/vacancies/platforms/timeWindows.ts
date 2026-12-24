/** Отрезок времени площадки; делится пополам, пока не влезет в то, что площадка отдаёт за запрос. */
export interface TimeWindow {
  readonly from: string;
  readonly to: string;
}

const MIN_WINDOW_MS = 60_000;

export const isoSeconds = (ms: number): string =>
  new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');

/** Новая половина сверху стека: свежее читается раньше. */
export function splitWindow(window: TimeWindow): TimeWindow[] | undefined {
  const from = Date.parse(window.from);
  const to = Date.parse(window.to);
  if (!(to - from > MIN_WINDOW_MS)) return undefined;
  const middle = isoSeconds(from + Math.floor((to - from) / 2));
  return [
    { from: window.from, to: middle },
    { from: middle, to: window.to },
  ];
}
