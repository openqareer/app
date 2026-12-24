import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_AVISO_PREVIO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'aviso-previo',
  title: 'Aviso prévio: trabalhado, indenizado e quantos dias',
  description:
    'Aviso prévio de 30 a 90 dias: como contar pelo tempo de casa, a diferença entre trabalhado e indenizado, a redução de horário e como usar esse mês.',
  h1: 'Aviso prévio: trabalhado, indenizado e quantos dias',
  crumb: 'Aviso prévio',
  eyebrow: 'Direitos',
  lead: 'O mês do aviso prévio é também o melhor mês para procurar emprego: você ainda recebe, tem horário livre garantido e pode dizer que está empregado.',
  short: {
    text: 'Se a empresa dispensa, o aviso é de 30 dias mais três por ano completo de casa, até 90. Trabalhado, você sai duas horas antes todo dia ou falta sete dias corridos no fim, sem desconto. Indenizado, você sai na hora e recebe o período em dinheiro. Se é você quem pede, são 30 dias.',
    table: {
      caption: 'Dias de aviso na dispensa',
      head: ['Anos completos na empresa', 'Dias'],
      rows: [
        ['Menos de 1', '30'],
        ['1', '33'],
        ['3', '39'],
        ['5', '45'],
        ['10', '60'],
        ['20 ou mais', '90'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Usar o aviso para achar a próxima vaga',
    href: '/signup',
    note: 'Receba vagas do seu perfil enquanto o salário ainda está entrando.',
    signedIn: true,
  },
  sections: [
    {
      id: 'contar',
      title: 'Como contar os dias',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A Lei 12.506 dá 30 dias a quem tem até um ano na empresa e soma três dias por ano de serviço, com limite de 60 dias extras. Só conta ano completo: quem tem quatro anos e onze meses soma doze dias, e não quinze.',
          sourceIds: ['l12506'],
        },
        {
          kind: 'paragraph',
          text: 'O aviso conta como tempo de serviço, mesmo indenizado. Isso empurra a data final do contrato e pode render mais um mês de 13º e de férias.',
          sourceIds: ['clt'],
        },
      ],
    },
    {
      id: 'trabalhado',
      title: 'Trabalhado: duas horas a menos ou sete dias',
      symptom: 'A empresa disse que não dá para reduzir o horário.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Na dispensa, a jornada cai duas horas por dia sem mexer no salário. Você pode trocar isso por sete dias corridos sem trabalhar. A escolha está na CLT e vale só quando a iniciativa é do empregador.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'Para procurar emprego, a troca depende da agenda. Duas horas por dia ajudam a encaixar entrevistas. Uma semana inteira serve para resolver mudança, curso ou várias entrevistas em outra cidade.',
        },
      ],
    },
    {
      id: 'indenizado',
      title: 'Indenizado: sair hoje e receber',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A empresa paga o período sem que você trabalhe. O valor entra na rescisão, que precisa ser paga em até dez dias contados do fim do contrato.',
          sourceIds: ['clt'],
        },
        {
          kind: 'example',
          title: 'Aviso indenizado de quem tem seis anos de casa',
          text: 'Salário: R$ 3.600\nDias de aviso: 30 + 18 = 48\nValor do dia: R$ 120\nAviso indenizado: R$ 5.760',
          why: 'As horas extras habituais também entram no cálculo. Confira se elas aparecem.',
        },
      ],
    },
    {
      id: 'novo',
      title: 'Consegui outro emprego durante o aviso',
      symptom: 'A vaga nova começa na segunda-feira.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Peça por escrito a dispensa do restante e junte a prova da contratação. Pelo entendimento do TST na Súmula 276, o direito ao aviso é irrenunciável, salvo se você comprova o novo emprego. Nesse caso a empresa libera e não paga os dias que faltam.',
          sourceIds: ['tst'],
        },
        {
          kind: 'paragraph',
          text: 'Se foi você quem pediu demissão, a liberação depende da empresa. Ela pode descontar os dias não cumpridos.',
          sourceIds: ['clt'],
        },
      ],
      action: {
        label: 'Responder rápido a uma proposta',
        href: '/signup',
        note: 'Com currículo e respostas prontos, a semana do aviso rende mais entrevistas.',
        signedIn: true,
      },
    },
    {
      id: 'usar',
      title: 'Um plano para os 30 dias',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Semana 1: atualize currículo e LinkedIn, escreva para quinze contatos.',
            'Semana 2: candidaturas e conversas, usando as duas horas livres.',
            'Semana 3: entrevistas, pedido de referência ao gestor.',
            'Semana 4: documentos da rescisão, plano de saúde, seguro-desemprego.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Peça a carta de referência antes do último dia. Depois as pessoas mudam de emprego e somem.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'O que você recebe quando pede para sair',
              href: '/pt-br/blog/pedido-de-demissao',
            },
            {
              label: 'Como usar o seguro-desemprego',
              href: '/pt-br/blog/seguro-desemprego-e-busca',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Posso faltar no aviso para fazer entrevista?',
      answer: 'Use as duas horas ou os sete dias. Outras faltas podem ser descontadas.',
    },
    {
      question: 'A empresa pode desistir da dispensa no meio do aviso?',
      answer:
        'Pode propor, e você decide se aceita. Se aceitar, o contrato segue como se nada tivesse acontecido.',
    },
    {
      question: 'Aviso prévio em casa existe?',
      answer:
        'A lei não prevê ficar em casa à disposição. Se pedirem isso, peça para tratar como indenizado e confirme com o sindicato.',
    },
    {
      question: 'Contrato de experiência tem aviso?',
      answer:
        'Em geral não, porque já tem data para acabar. Há exceção quando o contrato permite que qualquer lado encerre antes.',
    },
  ],
  sources: [
    {
      id: 'l12506',
      title: 'Lei 12.506/2011: aviso prévio proporcional',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12506.htm',
      date: '2026-12-21',
    },
    {
      id: 'tst',
      title: 'Novo emprego e pagamento do aviso-prévio: Súmula 276',
      publisher: 'Tribunal Superior do Trabalho',
      url: 'https://www.tst.jus.br/en/-/obten%C3%A7%C3%A3o-de-novo-emprego-n%C3%A3o-isenta-instituto-de-pagar-aviso-pr%C3%A9vio-a-analista',
      date: '2026-12-21',
    },
    {
      id: 'clt',
      title: 'CLT, artigos 477, 487 e 488',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
  ],
  related: ['pedido-de-demissao', 'demissao-por-acordo', 'seguro-desemprego-e-busca'],
  queries: [
    'aviso previo',
    'aviso previo indenizado',
    'aviso previo trabalhado como funciona',
    'aviso previo sao quantos dias',
  ],
};
