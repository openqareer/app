/** Место работы с периодом; даты после разбора — «2021» или «2021-03». */
interface DatedPlace {
  readonly startDate?: string;
  readonly endDate?: string;
  readonly current: boolean;
}

const monthsOf = (value: string | undefined): number | null => {
  const match = /^(\d{4})(?:-(\d{1,2}))?/u.exec(value ?? '');
  return match ? Number(match[1]) * 12 + (match[2] ? Number(match[2]) - 1 : 0) : null;
};

interface PlacePeriod {
  readonly end: number;
  readonly start: number;
}

/** Текущее место заканчивается позже любого; у места с одной датой другая берётся равной ей. */
function periodOf(place: DatedPlace): PlacePeriod | null {
  const start = monthsOf(place.startDate);
  const end = place.current ? Number.POSITIVE_INFINITY : monthsOf(place.endDate);
  if (start === null && end === null) return null;
  return { end: end ?? start!, start: start ?? end! };
}

const later = (left: number, right: number): number => (left === right ? 0 : right > left ? 1 : -1);

/**
 * Порядок профиля и резюме — от последнего места к первому, как бы ни записал его файл. Места без дат
 * остаются там, где стояли: их положение по времени неизвестно, а порядок файла — единственный намёк.
 */
export function latestFirst<T extends DatedPlace>(places: readonly T[]): T[] {
  const slots: number[] = [];
  const dated: Array<{ readonly place: T; readonly period: PlacePeriod }> = [];
  places.forEach((place, index) => {
    const period = periodOf(place);
    if (period) {
      slots.push(index);
      dated.push({ place, period });
    }
  });
  dated.sort((a, b) => later(a.period.end, b.period.end) || later(a.period.start, b.period.start));
  const ordered = [...places];
  slots.forEach((slot, rank) => {
    ordered[slot] = dated[rank]!.place;
  });
  return ordered;
}
