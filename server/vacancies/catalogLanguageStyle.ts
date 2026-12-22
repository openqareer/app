/**
 * B918: подписи, которые стиль каталога пишет по-русски, на других языках. Отдельный файл:
 * стиль и адрес стиля русских страниц не меняются.
 */
const CUT_LABELS: Readonly<Record<string, readonly [string, string]>> = {
  en: ['Show', 'Hide'],
  de: ['Anzeigen', 'Ausblenden'],
  es: ['Mostrar', 'Ocultar'],
  'pt-BR': ['Mostrar', 'Ocultar'],
  fr: ['Afficher', 'Masquer'],
};

export const CATALOG_LANGUAGE_STYLE = Object.entries(CUT_LABELS)
  .map(
    ([lang, [show, hide]]) =>
      `html[lang="${lang}"] .cat-cut>summary::after{content:"${show}"}` +
      `html[lang="${lang}"] .cat-cut[open]>summary::after{content:"${hide}"}`,
  )
  .join('');

function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

export const CATALOG_LANGUAGE_STYLESHEET_PATH = `/assets/catalog-lang-${fingerprint(CATALOG_LANGUAGE_STYLE)}.css`;
