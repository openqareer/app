/**
 * B874: португальские (Бразилия) тексты шапки и подвала статей, правовых страниц и 404: они пока без бандла
 * приложения. Страницы сайта берут тексты из словаря языка.
 */
import type { SiteContent } from './types';

export const PT_CONTENT: SiteContent = {
  chrome: {
    skip: 'Ir para o conteúdo',
    brandLabel: 'OpenQareer, início',
    sections: 'Seções',
    menu: 'Menu',
    pricing: 'Planos',
    faq: 'Perguntas',
    blog: 'Blog',
    support: 'Suporte',
    about: 'Sobre',
    signIn: 'Entrar',
    openWorkspace: 'Abrir minha área',
    admin: 'Administração',
    footerAbout:
      'Vagas das páginas de carreiras das empresas em uma só lista, um currículo para cada vaga feito com os seus dados, candidaturas e treino de entrevistas.',
    product: 'Produto',
    legal: 'Jurídico',
    // Os textos legais estão em inglês (e em russo); os links levam até eles.
    legalLinks: [
      'Termos (em inglês)',
      'Privacidade (em inglês)',
      'Consentimento (em inglês)',
      'Aviso de responsabilidade (em inglês)',
    ],
    cookieSettings: 'Preferências de cookies',
    home: 'Início',
    breadcrumbs: 'Trilha de navegação',
  },
};
