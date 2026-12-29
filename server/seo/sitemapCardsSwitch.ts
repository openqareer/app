/**
 * B976: выключатель отбора карточек (`OPENQAREER_SITEMAP_CARDS=off`) без отката выпуска.
 * Выключенный отбор не запускается, а то, что уже отдано поисковикам и в архив, остаётся:
 * пустой набор Google Indexing через сутки прочёл бы как снятие всех карточек.
 */
export function sitemapCardsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.OPENQAREER_SITEMAP_CARDS !== 'off';
}
