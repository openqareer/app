import React from 'react';

/**
 * B874: стили переключателя и строки-предложения не входят в стиль первой
 * отрисовки (он держится в одной части доставки, 12 КиБ) и грузятся, только
 * когда открыт второй язык.
 */
export function useLanguageStyles(needed: boolean): void {
  React.useEffect(() => {
    // Без стилей список остаётся рабочим штатным `<details>` со ссылками.
    if (needed) void import('./siteLanguage.css').catch(() => undefined);
  }, [needed]);
}
