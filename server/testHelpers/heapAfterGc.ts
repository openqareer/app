import { getHeapStatistics, setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

/**
 * Занятая куча после полной сборки мусора, для проверок того, что остаётся в памяти.
 * Строки длиннее мегабайта Node держит вне кучи: берите тексты короче.
 */
export function heapAfterGc(): number {
  setFlagsFromString('--expose-gc');
  const collect = runInNewContext('gc') as () => void;
  collect();
  collect();
  return getHeapStatistics().used_heap_size;
}
