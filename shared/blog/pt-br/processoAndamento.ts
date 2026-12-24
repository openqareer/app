import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_PROCESSO_ANDAMENTO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'processo-seletivo-em-andamento',
  title: 'Processo seletivo em andamento: o que o status quer dizer',
  description:
    '“Processo seletivo em andamento” há semanas? Veja o que o status mostra, o que ele não mostra, quando cobrar um retorno e que mensagem mandar.',
  h1: 'Processo seletivo em andamento: o que o status quer dizer',
  crumb: 'Status da candidatura',
  eyebrow: 'Acompanhamento',
  lead: 'Num processo seletivo em andamento, o status muda quando alguém da empresa move você de etapa. Se ninguém mexeu, ele fica parado, mesmo com a vaga quase preenchida.',
  short: {
    text: '“Em andamento” quer dizer que a sua candidatura não foi encerrada no sistema. Não quer dizer que alguém está lendo agora. Se já houve entrevista, espere o prazo combinado e mais um ou dois dias úteis e então escreva. Se nunca houve contato, continue se candidatando e reveja a vaga em duas semanas.',
    table: {
      caption: 'O que cada situação costuma indicar',
      head: ['Situação', 'O que fazer'],
      rows: [
        ['Em andamento, sem contato, até duas semanas', 'Seguir com outras vagas'],
        ['Em andamento, depois da entrevista', 'Cobrar no prazo combinado'],
        ['Etapa nova com teste', 'Fazer antes do vencimento'],
        ['Vaga saiu do ar, status igual', 'Contar como não'],
        ['Finalizado', 'Pedir retorno, se houve conversa'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Acompanhar candidaturas num só lugar',
    href: '/signup',
    note: 'Você registra a etapa e a data do próximo contato, sem depender do status de cada site.',
    signedIn: true,
  },
  sections: [
    {
      id: 'sistema',
      title: 'O que move o status',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Na Gupy, a candidatura passa por ordenação inicial, avaliações, entrevistas e decisão, e o status acompanha as etapas concluídas. A quantidade e o nome das etapas mudam em cada empresa.',
          sourceIds: ['etapas'],
        },
        {
          kind: 'paragraph',
          text: 'Outros sites usam palavras parecidas com sentidos diferentes. “Currículo visualizado” pode ser só uma abertura rápida. “Finalista” em um sistema é “em análise” em outro. Leia a legenda do próprio site e não compare.',
        },
      ],
    },
    {
      id: 'parado',
      title: 'Por que fica parado',
      symptom: 'Faz 25 dias que nada muda.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'O gestor viajou e ninguém marcou as entrevistas.',
            'A vaga foi congelada por orçamento.',
            'Um candidato está negociando, e os outros esperam em silêncio.',
            'A pessoa do RH fechou a vaga e esqueceu de encerrar as candidaturas.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Você não consegue saber qual delas é a sua. Consegue decidir o que fazer enquanto espera: nenhuma vaga merece parar as outras.',
        },
      ],
    },
    {
      id: 'cobrar',
      title: 'Quando e como cobrar',
      blocks: [
        {
          kind: 'paragraph',
          text: 'No fim de cada entrevista, pergunte: “Até quando vocês pretendem dar um retorno?”. A resposta vira a sua data. Passou o prazo, espere um ou dois dias úteis e mande uma mensagem só.',
        },
        {
          kind: 'example',
          title: 'Mensagem de retorno',
          text: 'Oi, Marcelo, tudo bem? Conversamos no dia 4 sobre a vaga de assistente de logística, e você comentou que teria novidade até o dia 11. O processo continua aberto? Sigo com interesse e tenho disponibilidade para a próxima etapa. Obrigada, Jéssica.',
          why: 'Lembra o contexto, cita o prazo que ele mesmo deu e faz uma pergunta de sim ou não.',
        },
        {
          kind: 'paragraph',
          text: 'Sem resposta, uma segunda tentativa depois de uma semana está de bom tamanho. Mais que isso não acelera nada.',
        },
      ],
    },
    {
      id: 'automatica',
      title: 'E se a recusa foi automática?',
      symptom: '“Seu perfil não segue no processo” chegou de madrugada.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Reprovação na hora costuma vir de um requisito marcado como obrigatório. Reveja o que você respondeu.',
        },
        {
          kind: 'paragraph',
          text: 'A LGPD dá o direito de pedir a revisão de decisões tomadas unicamente por tratamento automatizado, inclusive as que definem perfil profissional. A empresa deve informar os critérios usados, respeitado o segredo comercial. Escreva ao canal de privacidade que aparece na página da vaga.',
          sourceIds: ['lgpd'],
        },
        {
          kind: 'paragraph',
          text: 'O pedido traz explicação, raramente a vaga de volta. Faça quando a recusa não bate com o que você preencheu.',
        },
      ],
    },
    {
      id: 'contar',
      title: 'Quando dar por encerrado',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Sem contato depois de 30 dias, passe a candidatura para a lista de encerradas. Se ligarem, ótimo. Enquanto isso, você calcula a sua taxa de resposta com números reais.',
        },
      ],
      action: {
        label: 'Buscar as próximas vagas',
        href: '/signup',
        note: 'Novas opções entram na lista conforme são publicadas, com data e fonte.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Em andamento significa que passei?',
      answer: 'Não. Significa que a candidatura continua aberta no sistema.',
    },
    {
      question: 'Quanto tempo dura um processo seletivo?',
      answer:
        'Pode ser uma semana em loja e três meses em multinacional. Pergunte o prazo na primeira conversa.',
    },
    {
      question: 'Posso ligar para a empresa?',
      answer:
        'Se alguém do RH deu o telefone, pode. Ligar para a recepção sem ter falado com ninguém quase nunca ajuda.',
    },
    {
      question: 'Vale perguntar por que não passei?',
      answer:
        'Vale depois de uma entrevista. Peça um único ponto a melhorar, assim fica fácil responder.',
    },
  ],
  sources: [
    {
      id: 'etapas',
      title: 'Etapas do recrutamento: como funcionam e como acompanhar seu avanço',
      publisher: 'Gupy',
      url: 'https://www.gupy.io/blog-do-emprego/etapas-do-recrutamento',
      date: '2026-12-21',
    },
    {
      id: 'lgpd',
      title: 'Lei 13.709/2018 (LGPD), artigo 20: decisões automatizadas',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
      date: '2026-12-21',
    },
  ],
  related: ['gupy-como-funciona', 'nao-consigo-emprego', 'banco-de-talentos'],
  queries: [
    'processo seletivo em andamento o que significa',
    'processo seletivo em andamento gupy',
    'feedback entrevista de emprego',
    'quanto tempo demora um processo seletivo',
  ],
};
