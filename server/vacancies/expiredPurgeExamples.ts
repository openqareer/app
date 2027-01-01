/** B878: ровная выборка примеров из удаляемых, не больше двух пределов в базе. */
/** Столько примеров уходит в журнал. */
const EXAMPLES = 50;

/** Каждая `stride`-я из удаляемых: шаг растёт вместе с проходом, и примеры стоят по нему ровно. */
export interface ExampleSample {
  readonly stride: number;
  readonly items: readonly string[];
}

export const NO_EXAMPLES: ExampleSample = { stride: 1, items: [] };

/** `index` — которая по счёту удаляемая запись прохода. */
export function addExample(
  sample: ExampleSample,
  index: number,
  text: string,
  limit = EXAMPLES,
): ExampleSample {
  if (index % sample.stride !== 0) return sample;
  const items = [...sample.items, text];
  if (items.length < limit * 2) return { ...sample, items };
  return { stride: sample.stride * 2, items: items.filter((_, place) => place % 2 === 0) };
}

export function pickExamples({ items }: ExampleSample, limit = EXAMPLES): readonly string[] {
  if (items.length <= limit) return items;
  return Array.from(
    { length: limit },
    (_, place) => items[Math.floor((place * items.length) / limit)]!,
  );
}
