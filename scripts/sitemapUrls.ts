/** Адреса из готовой карты сайта — вход для сторожа политики адресов. */
export function sitemapUrls(sitemap: string): readonly string[] {
  return Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu), (match) => match[1] as string);
}
