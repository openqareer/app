import { relatedArticle } from './related';
import { guideSignupHref, type GuideText } from '../guideText';

const DAY_MONTH_YEAR = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** B874: rótulos do modelo de artigo em português do Brasil. */
export const PT_GUIDE_TEXT: GuideText = {
  source: 'Fonte',
  why: 'Por que funciona',
  weak: 'Fraco',
  strong: 'Melhor',
  whatWeDo: 'O que o OpenQareer faz',
  signedInOnly: 'Depois de entrar',
  symptomCause: 'Como saber se a causa é essa',
  symptomWhen: 'Quando isso vale para você',
  breadcrumbs: 'Trilha de navegação',
  home: 'Início',
  homeHref: '/pt-br',
  signupHref: guideSignupHref('pt-br'),
  finalTitle: 'Comece com um currículo que responda à vaga',
  finalText:
    'O Free não tem prazo: recomendações de cargos, compatibilidade com vagas e currículos adaptados.',
  finalAction: 'Começar grátis',
  faq: 'Perguntas e respostas',
  sources: 'Fontes',
  short: 'Em resumo',
  updated: 'Atualizado em',
  contents: 'Conteúdo',
  contentsLabel: 'Conteúdo do artigo',
  readAlso: 'Continue lendo',
  hubEyebrow: 'Busca de emprego',
  authorName: 'Alexey Denisov',
  authorTitle: 'CEO, OpenQareer',
  authorNote: 'Responsável pelo que o OpenQareer escreve aos candidatos.',
  formatDate: (iso) => DAY_MONTH_YEAR.format(new Date(`${iso}T00:00:00Z`)),
  related: relatedArticle('pt-br', 'Artigo'),
};
