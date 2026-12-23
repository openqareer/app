/**
 * B874: textos em português do Brasil. Sem plataformas nem seções russas. Só se
 * promete o que está em `CAPABILITIES` e `BOUNDARIES` (`shared/aeoSurface.ts`); os
 * limites dos planos repetem a grade `COMPARE_ROWS` e os preços vêm do layout, de
 * `tariffPrices`.
 */
import { PT_FAQ_TOPICS } from './ptFaq';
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
  home: {
    title: 'Que vagas combinam com você? Descubra pelo currículo · OpenQareer',
    description:
      'Envie seu currículo e veja os cargos que sua experiência sustenta, vagas com compatibilidade e um currículo e uma carta adaptados para cada uma.',
    kicker: 'Pare de procurar. Comece a escolher',
    heading: 'Escolha o cargo. Nós preparamos o resto',
    lead: 'Não sabe a que se candidatar? Envie seu currículo ou conte sobre o seu trabalho. Você vê os cargos que sua experiência sustenta, vagas abertas com a compatibilidade e, para as que escolher, um currículo e uma carta adaptados que você confere antes de enviar.',
    primary: 'Encontrar meus cargos',
    howKicker: 'Como funciona',
    howHeading: 'Cinco passos do currículo à proposta',
    howLead:
      'Você envia o currículo e escolhe vagas, nós preparamos os documentos. Quem envia as candidaturas e conversa com as empresas é você.',
    steps: [
      {
        title: 'Envie o currículo ou conte sobre você',
        text: 'Um currículo em PDF, ou seu perfil do LinkedIn conectado no aplicativo de desktop, vira um conjunto de dados, com uma verificação para sistemas de rastreamento de candidatos.',
      },
      {
        title: 'Veja quais cargos combinam',
        text: 'Cargos que sua experiência já sustenta, mesmo que você não saiba para onde ir, e as competências que faltam para os próximos.',
      },
      {
        title: 'Escolha vagas',
        text: 'Vagas das páginas de carreiras e do LinkedIn em uma lista sem duplicatas, cada uma com a compatibilidade.',
      },
      {
        title: 'Candidate-se',
        text: 'Um currículo para aquela vaga e uma carta de apresentação com os seus próprios dados. Você confere, edita e envia.',
      },
      {
        title: 'Entrevista e negociação',
        text: 'O treino de entrevistas está nos planos pagos. O Max traz ainda a análise posterior e ajuda para negociar a proposta.',
      },
    ],
    tools: {
      kicker: 'Ferramentas',
      heading: 'Experimente sem cadastro',
      calculator: {
        title: 'Calculadora de salário líquido',
        text: 'Quanto sobra depois dos impostos de 2026, por país.',
      },
      resume: {
        title: 'Criador de currículo',
        text: 'Passo a passo, com exemplos. Baixe em PDF ou DOCX.',
      },
      interviews: {
        title: 'Perguntas de entrevista',
        text: 'Por profissão, com a análise de uma boa resposta.',
      },
      relocation: {
        title: 'Para qual país se mudar',
        text: 'Caminhos abertos com seu passaporte e profissão.',
      },
    },
    tariffsHeading: 'Quanto do trabalho você quer delegar',
    tariffsLink: 'Comparar planos',
    faqHeading: 'Perguntas frequentes',
    faqLink: 'Todas as perguntas e respostas',
    faq: [
      {
        question: 'O que o plano gratuito inclui?',
        answer:
          'O Free não tem prazo e não pede cartão. Inclui recomendações de cargos, compatibilidade para um cargo e 2 candidaturas por mês com currículo e carta adaptados.',
      },
      {
        question: 'Quem envia as candidaturas?',
        answer:
          'Você. O OpenQareer prepara o currículo e a carta com os seus dados, e você confere e envia. A candidatura automática está prevista para o Max e ainda não está disponível.',
      },
      {
        question: 'O OpenQareer inventa experiência?',
        answer:
          'Não. Currículos e cartas são feitos só com dados do seu perfil, e você pode editar o texto antes de enviar.',
      },
      {
        question: 'Minha empresa atual vê que estou procurando?',
        answer: 'Seu perfil só você vê. As empresas recebem apenas as candidaturas que você envia.',
      },
    ],
    endHeading: 'Comece pelo seu currículo',
    endText: 'Envie e veja quais cargos sua experiência sustenta hoje.',
    endAction: 'Começar grátis',
  },
  tariffs: {
    title: 'Preços do OpenQareer: Free e planos mensais',
    description:
      'Free sem prazo, e Standard, Pro e Max: compatibilidade com vagas, currículo e carta adaptados, coach de carreira com IA e treino de entrevistas.',
    kicker: 'Planos',
    heading: 'Da escolha do cargo à proposta',
    lead: 'Comece de graça: veja quais cargos sua experiência sustenta e abra as vagas que combinam. Escolha um plano pago quando precisar de mais candidaturas, cargos e treino de entrevistas.',
    recommended: 'Recomendado',
    stepsHeading: 'Como funciona uma candidatura em todos os planos',
    steps: [
      {
        title: 'Escolha uma vaga',
        text: 'Escolha um emprego com a compatibilidade e veja o que falta.',
      },
      {
        title: 'Currículo e carta',
        text: 'O OpenQareer prepara os dois para aquela vaga com os seus dados.',
      },
      {
        title: 'Confira e envie',
        text: 'Você lê, edita e envia a candidatura.',
      },
    ],
    paymentHeading: 'Pagamento',
    payment: [
      {
        question: 'Como cancelo?',
        answer:
          'Desative a renovação automática na sua conta, em “Assinatura e pagamento”. O plano vale até o fim do mês pago. Sem renovação automática, o mês seguinte não é cobrado.',
      },
      {
        question: 'O que acontece depois que eu cancelo?',
        answer: 'Seu perfil, seus cargos e o histórico de candidaturas continuam no Free.',
      },
      {
        question: 'Posso ter o dinheiro de volta?',
        answer: 'Sim. Escreva para support@openqareer.com.',
      },
      {
        question: 'Em que moeda estão os preços?',
        answer: 'Os preços aparecem na moeda da sua região. Você vê o valor exato antes de pagar.',
      },
    ],
  },
  tiers: {
    free: {
      who: 'Saber onde você está',
      term: 'sem prazo',
      points: [
        'Recomendações de cargos',
        'Compatibilidade com vagas: 1 cargo',
        'Editor de currículo, importação do LinkedIn e verificação ATS',
        'Currículo e carta adaptados: 2 por mês',
        'Coach de carreira com IA: 3 conversas por mês',
      ],
      action: 'Começar grátis',
    },
    go: {
      who: 'Mais cargos e candidaturas',
      term: 'por mês',
      lead: 'Tudo do Free, mais:',
      points: [
        'Compatibilidade com vagas: 3 cargos',
        'Currículo e carta adaptados: 30 por mês',
        'Treino de entrevistas: 3 por mês',
        'Um caminho até pessoas da empresa de interesse e um plano para as primeiras semanas',
        'Coach de carreira com IA: 10 conversas por mês',
      ],
      action: 'Escolher Standard',
    },
    pro: {
      who: 'Preparação para entrevistas e todos os cargos',
      term: 'por mês',
      lead: 'Tudo do Standard, mais:',
      points: [
        'Compatibilidade com vagas: todos os cargos',
        'Currículo e carta adaptados: 150 por mês',
        'Treino de entrevistas: 15 por mês',
        'Perguntas de entrevista e testes de competências',
        'Coach de carreira com IA: 40 conversas por mês',
      ],
      action: 'Escolher Pro',
    },
    max: {
      who: 'Uma busca intensa',
      term: 'por mês',
      lead: 'Tudo do Pro, mais:',
      points: [
        'Currículo e carta adaptados: ilimitado',
        'Treino de entrevistas: ilimitado',
        'Análise das suas entrevistas',
        'Ajuda para negociar a proposta',
        'Apoio com a sua conta do LinkedIn e otimização do perfil',
        'Coach de carreira com IA: ilimitado',
        'Candidatura automática (mais adiante)',
      ],
      action: 'Escolher Max',
    },
  },
  faq: {
    title: 'Perguntas e respostas sobre busca de emprego · OpenQareer',
    description:
      'Como escolher um cargo, escrever um currículo para sistemas ATS, candidatar-se, passar na entrevista e falar da proposta, e como o OpenQareer funciona.',
    heading: 'Perguntas e respostas',
    lead: 'Respostas curtas sobre a busca de emprego e sobre o serviço.',
    topics: PT_FAQ_TOPICS,
  },
  support: {
    title: 'Suporte do OpenQareer',
    description:
      'Fale com o suporte do OpenQareer por e-mail sobre seu currículo, as vagas, os planos ou seus dados.',
    heading: 'Suporte',
    lead: 'Escreva para support@openqareer.com. Respondemos em um dia útil.',
    cards: [
      {
        title: 'O que incluir',
        text: 'O e-mail da sua conta, o que você fez, o que esperava e o que aconteceu. Uma captura de tela ajuda. Nunca envie sua senha.',
      },
      {
        title: 'Reembolsos',
        text: 'Escreva do e-mail da sua conta e diga de qual pagamento se trata.',
      },
      {
        title: 'Seus dados',
        text: 'Você pode exportar seus dados e apagá-los junto com a conta nas configurações da sua área.',
      },
    ],
  },
  about: {
    title: 'Sobre o OpenQareer',
    description:
      'O que o OpenQareer faz, quem faz, de onde vêm as vagas e como a compatibilidade é usada.',
    heading: 'Sobre o OpenQareer',
    lead: 'O OpenQareer ajuda você a escolher um cargo a partir da sua própria experiência e a preparar cada candidatura para ele.',
    sections: [
      {
        title: 'O que faz',
        paragraphs: [
          'Transforma um currículo ou um perfil do LinkedIn em um conjunto de dados, mostra quais cargos esses dados sustentam, compara as vagas com eles e prepara um currículo e uma carta para a que você escolher.',
          'Não é uma agência de recrutamento e não promete emprego. Nada chega a uma empresa sem você.',
        ],
      },
      {
        title: 'De onde vêm as vagas',
        paragraphs: [
          'Das páginas de carreiras das empresas (Greenhouse, Lever, Ashby, Workable, Recruitee), de fontes abertas de vagas e do LinkedIn. Duplicatas são unidas em um só cartão com empresa, local, fonte e data de observação.',
        ],
      },
      {
        title: 'Quem faz',
        paragraphs: ['O OpenQareer foi fundado por Alexey Denisov.'],
      },
    ],
  },
};
