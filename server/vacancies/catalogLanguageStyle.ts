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

/** Подписи колонок и кнопки совпадения в переводах длиннее колонки: переносятся на две строки. */
const LONG_LABELS =
  'html[lang] .jt th{white-space:normal}' +
  'html[lang] .jt .fit{white-space:normal;text-align:left;line-height:1.3}' +
  // На телефоне подписи полей карточки шире русских («Unternehmen», «Entreprise»).
  '@media(max-width:1099px){html[lang] .ps .jt td.c2,html[lang] .ps .jt td.c3,' +
  'html[lang] .ps .jt td.c4,html[lang] .ps .jt td.c5{grid-template-columns:104px minmax(0,1fr)}}';

export const CATALOG_LANGUAGE_STYLE =
  Object.entries(CUT_LABELS)
    .map(
      ([lang, [show, hide]]) =>
        `html[lang="${lang}"] .cat-cut>summary::after{content:"${show}"}` +
        `html[lang="${lang}"] .cat-cut[open]>summary::after{content:"${hide}"}`,
    )
    .join('') + LONG_LABELS;

function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

export const CATALOG_LANGUAGE_STYLESHEET_PATH = `/assets/catalog-lang-${fingerprint(CATALOG_LANGUAGE_STYLE)}.css`;

/** Файл, который кладёт сборка: адрес и содержимое. */
export const CATALOG_LANGUAGE_FILE = {
  path: CATALOG_LANGUAGE_STYLESHEET_PATH,
  css: CATALOG_LANGUAGE_STYLE,
} as const;
