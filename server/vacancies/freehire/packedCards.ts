import { deserialize, serialize } from 'node:v8';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';

/**
 * B911: прочитанная карточка живёт весь срок процесса вместе с полным текстом (26.12: 173–430 МБ
 * кучи перед падениями обслуживания), поэтому лежит сжатой и вне кучи V8.
 */
export function packCard(vacancy: UnifiedVacancy): Uint8Array {
  // Копия в свой буфер: ответ zlib — кусок 16 КБ, и ссылка на него держала бы их все.
  return new Uint8Array(deflateRawSync(serialize(vacancy)));
}

export function unpackCard(packed: Uint8Array): UnifiedVacancy {
  return deserialize(inflateRawSync(packed)) as UnifiedVacancy;
}

/** Дольше этого распаковка большой доски поток не держит. */
const SLICE_MS = 10;

export async function unpackCards(packed: Iterable<Uint8Array>): Promise<UnifiedVacancy[]> {
  const cards: UnifiedVacancy[] = [];
  let sliceStart = performance.now();
  for (const card of packed) {
    cards.push(unpackCard(card));
    if (performance.now() - sliceStart < SLICE_MS) continue;
    await new Promise((resolve) => setImmediate(resolve));
    sliceStart = performance.now();
  }
  return cards;
}
