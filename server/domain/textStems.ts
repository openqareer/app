/** Основы слов и числа: «сократил сроки на 30 %» и «сроки сокращены на 30 %» — одно и то же. */
export function stems(text: string): string[] {
  const words =
    text
      .toLocaleLowerCase('ru')
      .replace(/ё/gu, 'е')
      .match(/\p{L}{3,}|\d+/gu) ?? [];
  return [...new Set(words.map((word) => word.slice(0, 5)))];
}

const SAME_SHARE = 0.85;
/** Уточнение модель часто пишет другими словами: в одном месте пакета хватает и меньшего сходства. */
export const RETOLD_SHARE = 0.6;

export function saysTheSame(left: string, right: string, share = SAME_SHARE): boolean {
  const [a, b] = [stems(left), stems(right)];
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length === 0) return false;
  return short.filter((stem) => long.includes(stem)).length / short.length >= share;
}
