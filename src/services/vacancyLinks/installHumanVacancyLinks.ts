import { humanVacancyUrl } from '../../../shared/humanVacancyUrl';

/** Переход, новая вкладка средней кнопкой и «копировать адрес» из меню. */
const EVENTS = ['click', 'auxclick', 'contextmenu'] as const;

/**
 * Одно место на все ссылки кабинета и приложения: адрес вакансии заменяется рабочим до того,
 * как по нему перейдут. Захват, чтобы успеть раньше перехватчика внешних ссылок `.app`.
 */
export function installHumanVacancyLinks(root: Document): () => void {
  const rewrite = (event: Event) => {
    const target = event.target instanceof Element ? event.target : null;
    const link = target?.closest('a[href]');
    const href = link?.getAttribute('href');
    if (!link || !href) return;
    const human = humanVacancyUrl(href);
    if (human !== href) link.setAttribute('href', human);
  };
  for (const type of EVENTS) root.addEventListener(type, rewrite, true);
  return () => {
    for (const type of EVENTS) root.removeEventListener(type, rewrite, true);
  };
}
