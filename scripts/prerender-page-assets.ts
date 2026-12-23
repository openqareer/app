/** B918: стиль, уже подключённый ссылкой, второй раз в подсказках не нужен (~90 байт на страницу). */
export function joinPageAssets(sheets: string, hints: string): string {
  const fresh = hints.replace(
    /<link rel="preload" as="style" crossorigin href="([^"]+)">/gu,
    (link, href: string) => (sheets.includes(`href="${href}"`) ? '' : link),
  );
  return sheets + fresh;
}
