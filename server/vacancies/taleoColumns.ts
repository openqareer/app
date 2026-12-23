/**
 * Столбцы списка Oracle Taleo (B889). Список отдаёт только значения, а подписи
 * столбцов лежат в странице раздела. На Agnico Eagle и Chicago Transit Authority дата
 * в списке подписана «Unposting Date» — это срок снятия вакансии, не её публикация:
 * 23 вакансии получили «дату публикации» до 15.01.2027 и встали первыми в списке.
 */

const NOT_A_POSTING_DATE = /unposting|closing|expir|deadline|\bend\b|until/i;
const NOT_A_DATA_COLUMN = /^(icons?|actions?)$/i;

function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Подписи столбцов данных в том же порядке, в каком Taleo присылает `column`. */
export function taleoColumnHeaders(html: string): string[] {
  const row =
    /<tr\b[^>]*class="[^"]*\bheaders\b[^"]*"[^>]*>([\s\S]*?)<\/tr>/i.exec(html)?.[1] ?? '';
  return [...row.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)]
    .map((match) => plainText(match[1] ?? ''))
    .filter((label) => label !== '' && !NOT_A_DATA_COLUMN.test(label));
}

/** Дата публикации из строки списка; срок снятия по подписи столбца — не она. */
export function taleoPostedAt(
  columns: readonly string[],
  headers: readonly string[],
): string | undefined {
  return columns.find(
    (value, index) =>
      !Number.isNaN(Date.parse(value)) &&
      /[a-z]{3}\s+\d{1,2},\s+\d{4}/i.test(value) &&
      !NOT_A_POSTING_DATE.test(headers[index] ?? ''),
  );
}
