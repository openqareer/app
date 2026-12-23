/** Основы слов и числа: «сократил сроки на 30 %» и «сроки сокращены на 30 %» — одно и то же. */
export function stems(text: string): string[] {
  const words =
    text
      .toLocaleLowerCase('ru')
      .replace(/ё/gu, 'е')
      .match(/\p{L}{3,}|\d+/gu) ?? [];
  return [...new Set(words.map((word) => word.slice(0, 5)))];
}
