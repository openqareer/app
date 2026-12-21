import { relatedArticle } from './related';
import { guideSignupHref, type GuideText } from '../guideText';

const DAY_MONTH_YEAR = new Intl.DateTimeFormat('es', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** B874: rótulos de la plantilla de artículo en español. */
export const ES_GUIDE_TEXT: GuideText = {
  source: 'Fuente',
  why: 'Por qué funciona',
  weak: 'Flojo',
  strong: 'Mejor',
  whatWeDo: 'Qué hace OpenQareer',
  signedInOnly: 'Al iniciar sesión',
  symptomCause: 'Cómo saber si la causa es esta',
  symptomWhen: 'Cuándo te pasa',
  breadcrumbs: 'Ruta de navegación',
  home: 'Inicio',
  homeHref: '/es',
  signupHref: guideSignupHref('es'),
  finalTitle: 'Empieza con un currículum que responda a la oferta',
  finalText:
    'Free no tiene límite de tiempo: recomendaciones de puestos, compatibilidad con ofertas y currículums adaptados.',
  finalAction: 'Empezar gratis',
  faq: 'Preguntas y respuestas',
  sources: 'Fuentes',
  short: 'En resumen',
  updated: 'Actualizado',
  contents: 'Contenido',
  contentsLabel: 'Contenido del artículo',
  readAlso: 'Sigue leyendo',
  hubEyebrow: 'Búsqueda de empleo',
  authorName: 'Alexey Denisov',
  authorTitle: 'CEO, OpenQareer',
  authorNote: 'Responsable de lo que OpenQareer escribe a los candidatos.',
  formatDate: (iso) => DAY_MONTH_YEAR.format(new Date(`${iso}T00:00:00Z`)),
  related: relatedArticle('es', 'Artículo'),
};
