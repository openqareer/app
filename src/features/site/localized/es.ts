/**
 * B874: испанские тексты шапки и подвала статей, правовых страниц и 404: они пока без бандла
 * приложения. Страницы сайта берут тексты из словаря языка.
 */
import type { SiteContent } from './types';

export const ES_CONTENT: SiteContent = {
  chrome: {
    skip: 'Saltar al contenido',
    brandLabel: 'OpenQareer, inicio',
    sections: 'Secciones',
    menu: 'Menú',
    pricing: 'Planes',
    faq: 'Preguntas',
    blog: 'Blog',
    support: 'Soporte',
    about: 'Quiénes somos',
    signIn: 'Iniciar sesión',
    openWorkspace: 'Abrir mi espacio',
    admin: 'Administración',
    footerAbout:
      'Ofertas de las páginas de empleo de las empresas en una sola lista, un currículum para cada oferta hecho con tus datos, candidaturas y práctica de entrevistas.',
    product: 'Producto',
    legal: 'Legal',
    // Los textos legales están en inglés (y en ruso); los enlaces llevan a ellos.
    legalLinks: [
      'Términos (en inglés)',
      'Privacidad (en inglés)',
      'Consentimiento (en inglés)',
      'Exención de responsabilidad (en inglés)',
    ],
    cookieSettings: 'Ajustes de cookies',
    home: 'Inicio',
    breadcrumbs: 'Ruta de navegación',
  },
};
