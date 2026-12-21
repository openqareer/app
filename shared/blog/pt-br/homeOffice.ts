import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_HOME_OFFICE: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'vagas-home-office',
  title: 'Vagas home office: onde buscar e o que perguntar antes',
  description:
    'Vagas home office de verdade: onde procurar, como separar remoto de híbrido, o que a CLT diz sobre contrato e despesas e que perguntas fazer na entrevista.',
  h1: 'Vagas home office: onde buscar e o que perguntar',
  crumb: 'Home office',
  eyebrow: 'Trabalho remoto',
  lead: 'Muita vaga “home office” pede três dias no escritório. Outras tantas são venda por comissão. Dá para separar em poucos minutos.',
  short: {
    text: 'Procure por “remoto”, “teletrabalho” e “home office”, porque cada site usa um termo. No anúncio, confira cidade exigida, dias presenciais e regime. Pergunte na entrevista quem paga equipamento e internet e peça que isso vá para o contrato. Na CLT, o teletrabalho precisa estar escrito no contrato.',
    table: {
      caption: 'O que o anúncio diz e o que perguntar',
      head: ['Texto do anúncio', 'Pergunta'],
      rows: [
        ['Home office, residir em São Paulo', 'Quantos dias no escritório?'],
        ['Remoto após a experiência', 'Isso vai estar no contrato?'],
        ['Ganhos de até R$ 8 mil', 'Quanto é fixo?'],
        ['Remoto para todo o Brasil', 'O salário muda por região?'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Filtrar vagas remotas para o seu currículo',
    href: '/signup',
    note: 'A lista traz o modelo de trabalho que o anúncio informa e o quanto a vaga combina com você.',
    signedIn: true,
  },
  sections: [
    {
      id: 'onde',
      title: 'Onde procurar',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Página de carreiras de empresas que já trabalham a distância, sobretudo tecnologia, educação e serviços financeiros.',
            'Sites de vagas com filtro de modelo, usando os três termos.',
            'Grupos da sua profissão, conferindo sempre a origem.',
            'Empresas de fora que contratam na América Latina.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Vaga remota recebe candidatura do país inteiro. Por isso o currículo precisa mostrar logo no começo que você cumpre o requisito principal e que já trabalhou com autonomia: prazo próprio, registro por escrito, ferramentas de reunião e de tarefas.',
        },
      ],
    },
    {
      id: 'sem-experiencia',
      title: 'Home office sem experiência existe?',
      symptom: 'Os resultados são “digitador em casa, R$ 300 por dia”.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Existe em atendimento, suporte, vendas internas e moderação, quase sempre com treinamento, horário fixo e, às vezes, equipamento da empresa. Anúncio que paga alto por tarefa simples e pede cadastro com taxa é golpe conhecido.',
        },
        {
          kind: 'paragraph',
          text: 'Vale lembrar que, pela CLT, teleatendimento e telemarketing não são a mesma coisa que teletrabalho e têm regras próprias.',
          sourceIds: ['clt'],
        },
      ],
    },
    {
      id: 'contrato',
      title: 'O que a CLT exige no papel',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A modalidade precisa constar do contrato individual. Ir ao escritório de vez em quando, mesmo com frequência, para atividades específicas não desfaz o regime.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'Quem paga equipamento, internet e luz é assunto do contrato escrito. A lei manda registrar o combinado e não fixa um valor. Se o contrato não fala nada, pergunte antes de assinar.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'A empresa pode chamar de volta ao presencial por decisão dela, com pelo menos quinze dias de transição e aditivo. Mudar de cidade por conta própria é um risco: salvo acordo, as despesas da volta ficam com você.',
          sourceIds: ['clt'],
        },
      ],
    },
    {
      id: 'perguntas',
      title: 'Perguntas para a entrevista',
      symptom: 'Você só descobriu os dias presenciais na segunda semana.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'O time todo é remoto ou só esta vaga?',
            'Há controle de horário ou o trabalho é por entrega?',
            'Como vocês acompanham quem está começando?',
            'Qual foi a última vez que o time se encontrou? Quem pagou?',
            'O que acontece se a política de remoto mudar?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'A terceira resposta é a mais reveladora. Quem recebe gente nova a distância com frequência descreve um roteiro. Quem nunca pensou nisso improvisa.',
        },
      ],
      action: {
        label: 'Mostrar no currículo que você trabalha a distância',
        href: '/signup',
        note: 'Aponte projetos, ferramentas e resultados de períodos remotos que você confirmou.',
        signedIn: true,
      },
    },
    {
      id: 'casa',
      title: 'Antes de aceitar, teste a sua rotina',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Some o que muda: luz, internet melhor, cadeira, almoço em casa, menos transporte. Conte também a parte que não vai para a planilha. Se em casa não há porta que feche, combine horários com quem mora com você ou procure uma vaga híbrida.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Home office e teletrabalho são a mesma coisa?',
      answer: 'No uso comum, sim. A CLT fala em teletrabalho ou trabalho remoto.',
    },
    {
      question: 'A empresa tem que dar ajuda de custo?',
      answer:
        'A lei exige que o contrato escrito trate disso, sem obrigar um valor. Convenção coletiva pode prever mais.',
    },
    {
      question: 'Estagiário pode trabalhar de casa?',
      answer: 'Pode. A CLT permite o regime também para estagiários e aprendizes.',
    },
    {
      question: 'Quem tem filho pequeno tem prioridade?',
      answer:
        'Empregados com deficiência e com filho ou criança sob guarda de até quatro anos têm prioridade nas vagas que podem ser feitas a distância.',
    },
  ],
  sources: [
    {
      id: 'clt',
      title: 'CLT, artigos 75-B a 75-F: teletrabalho',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
  ],
  related: ['golpe-vaga-de-emprego', 'vagas-em-dolar-para-brasileiros', 'clt-ou-pj'],
  queries: [
    'vagas home office',
    'vagas home office sem experiência',
    'vagas remotas home office',
    'sites de vagas home office',
  ],
};
