/** Содержимое элемента до его собственного закрывающего тега: вложенные теги того же имени не обрывают текст. */
export function elementInnerHtml(
  html: string,
  tagName: string,
  opening: RegExpExecArray,
): { content: string; end: number } | undefined {
  if (opening.index === undefined) return undefined;
  const start = opening.index + opening[0].length;
  const tags = new RegExp('</?' + tagName + '\\b[^<>]{0,4000}>', 'gi');
  tags.lastIndex = start;
  let depth = 1;
  let match: RegExpExecArray | null;
  while ((match = tags.exec(html)) !== null) {
    if (/^<\//.test(match[0])) depth -= 1;
    else if (!/\/>$/.test(match[0])) depth += 1;
    if (depth === 0) return { content: html.slice(start, match.index), end: tags.lastIndex };
  }
  return undefined;
}
