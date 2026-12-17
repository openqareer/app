/** B874: «страница не найдена» на языке префикса; отдаётся со статусом 404. */
import type { TranslatedLanguageCode } from '../../../../shared/guides/localized';

export interface NotFoundText {
  readonly title: string;
  readonly heading: string;
  readonly text: string;
  readonly home: string;
}

export const NOT_FOUND_TEXT: Readonly<Record<TranslatedLanguageCode, NotFoundText>> = {
  en: {
    title: 'Page not found | OpenQareer',
    heading: 'Page not found',
    text: 'There is no page at this address. Check it or start from the home page.',
    home: 'Home page',
  },
  de: {
    title: 'Seite nicht gefunden | OpenQareer',
    heading: 'Seite nicht gefunden',
    text: 'Unter dieser Adresse gibt es keine Seite. Prüfen Sie die Adresse oder beginnen Sie auf der Startseite.',
    home: 'Zur Startseite',
  },
  es: {
    title: 'Página no encontrada | OpenQareer',
    heading: 'Página no encontrada',
    text: 'No hay ninguna página en esta dirección. Revísala o empieza en la página de inicio.',
    home: 'Ir al inicio',
  },
  'pt-br': {
    title: 'Página não encontrada | OpenQareer',
    heading: 'Página não encontrada',
    text: 'Não há página neste endereço. Confira o endereço ou comece pela página inicial.',
    home: 'Ir para o início',
  },
  fr: {
    title: 'Page introuvable | OpenQareer',
    heading: 'Page introuvable',
    text: 'Il n’y a pas de page à cette adresse. Vérifiez-la ou repartez de l’accueil.',
    home: 'Aller à l’accueil',
  },
};
