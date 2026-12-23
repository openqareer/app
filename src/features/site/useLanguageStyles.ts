import React from 'react';

/**
 * B874: стили переключателя и строки-предложения не входят в общий стиль первой
 * отрисовки (он держится в одной части доставки, 12 КиБ), а лежат отдельным файлом.
 * Готовые страницы подключают его ссылкой (`scripts/prerender-switcher-styles.ts`),
 * здесь он берётся там, где приложение рисует шапку без готовой страницы.
 */
export function useLanguageStyles(needed: boolean): void {
  React.useEffect(() => {
    // Без стилей список остаётся рабочим штатным `<details>` со ссылками.
    if (needed) void import('./siteLanguage.css').catch(() => undefined);
  }, [needed]);
}
