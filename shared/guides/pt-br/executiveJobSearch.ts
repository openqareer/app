import type { LocalizedGuide } from '../localized';

export const PT_BR_GUIDE_EXECUTIVOS: LocalizedGuide = {
  language: 'pt-br',
  kind: 'guides',
  slug: 'busca-de-emprego-para-executivos',
  title: 'Busca de emprego para executivos: o método na prática',
  description:
    'Busca de emprego para executivos: defina o alvo, mostre seu escopo, combine contatos, headhunters e vagas publicadas e prepare entrevista e proposta.',
  h1: 'Busca de emprego para executivos: como organizar',
  crumb: 'Emprego para executivos',
  eyebrow: 'Liderança',
  lead: 'Em cargos de liderança, o que é publicado é só uma parte do mercado. A busca anda quando o alvo está claro e vários canais trabalham ao mesmo tempo.',
  short: {
    text: 'Defina dois ou três alvos: área, porte de empresa, setor e a situação que você sabe resolver. Resuma escopo e resultados na primeira página do currículo. Trabalhe em paralelo contatos, headhunters, vagas publicadas e abordagem direta, e anote cada conversa com a data do próximo retorno.',
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Ver vagas que combinam com seu perfil',
    href: '/signup',
    note: 'Envie o currículo, confirme os dados e veja as vagas selecionadas para o cargo que você procura.',
    signedIn: true,
  },
  sections: [
    {
      id: 'alvo',
      title: 'Defina o alvo antes de ligar para alguém',
      symptom: 'Você se diz aberto a tudo e ninguém sabe para o que indicar.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Área: direção geral, finanças, operações, comercial, tecnologia ou pessoas.',
            'Situação: crescimento, reestruturação, sucessão ou integração depois de uma aquisição.',
            'Tipo de empresa: familiar, multinacional ou investida por um fundo.',
            'Região e modelo de trabalho.',
            'Remuneração aceitável, fixa e variável, em CLT ou PJ.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Um bom alvo cabe em uma frase que seu contato consegue repetir a outra pessoa.',
        },
      ],
    },
    {
      id: 'curriculo',
      title: 'Um currículo que mostre escopo e decisões',
      symptom: 'A lista traz responsabilidades, mas não o que você mudou.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Em cada cargo, informe orçamento, equipe, países e a quem você respondia, respeitando seus compromissos de confidencialidade. Depois conte a situação encontrada, a decisão tomada e o resultado.',
        },
        {
          kind: 'compare',
          weak: 'Responsável pela estratégia comercial.',
          strong:
            'Unifiquei duas equipes comerciais depois de uma aquisição, com uma carteira única de grandes contas e uma política de preços comum.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Preparar o currículo', href: '/pt-br/tools/resume' },
            { label: 'Emprego depois dos 50', href: '/pt-br/blog/emprego-depois-dos-50' },
          ],
        },
      ],
    },
    {
      id: 'canais',
      title: 'Quatro canais em paralelo',
      blocks: [
        {
          kind: 'table',
          caption: 'O que fazer em cada canal',
          head: ['Canal', 'Ação útil'],
          rows: [
            ['Contatos', 'Peça opinião sobre um tema concreto, não uma vaga'],
            ['Headhunters', 'Envie alvo e escopo e mantenha atualizado'],
            ['Vagas publicadas', 'Responda com currículo ajustado'],
            ['Abordagem direta', 'Escreva a quem decide sobre o problema dele'],
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'LinkedIn para conseguir emprego',
              href: '/pt-br/blog/linkedin-para-conseguir-emprego',
            },
            { label: 'Recolocação profissional', href: '/pt-br/blog/recolocacao-profissional' },
          ],
        },
      ],
      action: {
        label: 'Acompanhar suas candidaturas',
        href: '/signup',
        note: 'Vagas, currículo e cartas ficam no mesmo lugar, e cada candidatura só sai quando você clica.',
        signedIn: true,
      },
    },
    {
      id: 'proposta',
      title: 'Entrevistas e proposta',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Prepare três situações: uma reestruturação, uma divergência na diretoria e uma decisão difícil sobre uma equipe.',
            'Pergunte o que precisa ter mudado ao fim de um ano.',
            'Esclareça mandato, recursos e subordinação antes de falar em valores.',
            'Confira por escrito o variável, o regime de contratação, a não concorrência e as condições de saída.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Contraproposta salarial', href: '/pt-br/blog/contraproposta-salarial' },
            { label: 'CLT ou PJ', href: '/pt-br/blog/clt-ou-pj' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Devo anunciar que estou procurando?',
      answer:
        'Só se sua situação permitir. Se você ainda está na empresa, comece por pessoas de confiança e peça discrição.',
    },
    {
      question: 'Como explicar um desligamento?',
      answer: 'Com uma frase objetiva sobre o contexto e, em seguida, o que você procura agora.',
    },
    {
      question: 'Vale considerar posições interinas?',
      answer:
        'Sim, se projetos com prazo combinam com você. Mostre intervenções concretas e o resultado delas.',
    },
    {
      question: 'Quando falar de remuneração?',
      answer:
        'Confirme cedo que as faixas são compatíveis e negocie quando conhecer o escopo do cargo.',
    },
  ],
  sources: [],
  related: ['contraproposta-salarial', 'recolocacao-profissional', 'emprego-depois-dos-50'],
  queries: ['busca de emprego para executivos', 'recolocação de executivos'],
};
