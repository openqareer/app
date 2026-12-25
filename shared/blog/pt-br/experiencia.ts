import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_PERIODO_EXPERIENCIA: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'periodo-de-experiencia',
  title: 'Período de experiência: prazo, direitos e fim do contrato',
  description:
    'Período de experiência na CLT: até 90 dias, uma única prorrogação, carteira anotada desde o começo. O que você recebe no fim e o que perguntar no dia 30.',
  h1: 'Período de experiência: prazo, direitos e fim do contrato',
  crumb: 'Experiência',
  eyebrow: 'Direitos',
  lead: 'O período de experiência não é um teste informal. É um contrato com data para acabar, e quase todos os direitos já valem no primeiro dia.',
  short: {
    text: 'O contrato de experiência dura no máximo 90 dias e pode ser prorrogado uma vez, como em 45 mais 45. A carteira é anotada em até cinco dias úteis. No fim do prazo, qualquer lado pode encerrar sem multa. Se a empresa encerra antes, paga metade do que faltava. Se ninguém diz nada, o contrato continua por prazo indeterminado.',
    table: {
      caption: 'Como o contrato pode terminar',
      head: ['Situação', 'O que acontece'],
      rows: [
        ['No último dia do prazo', 'Salário, 13º e férias proporcionais, FGTS'],
        ['Empresa encerra antes', 'Também metade dos dias que faltavam'],
        ['Você sai antes', 'Pode ter de indenizar a empresa'],
        ['Passou do prazo e você continua', 'Vira prazo indeterminado'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Manter outras conversas abertas',
    href: '/signup',
    note: 'Até o fim da experiência, continuar olhando vagas é prudência. Elas chegam já comparadas com o seu perfil.',
    signedIn: true,
  },
  sections: [
    {
      id: 'prazo',
      title: '90 dias, com uma prorrogação só',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A CLT limita a experiência a 90 dias. O contrato pode ser prorrogado uma única vez: na segunda prorrogação, ele passa a valer sem prazo.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'Conte em dias corridos. Um contrato de 45 dias que começa em 4 de janeiro termina em 17 de fevereiro. Prorrogado por mais 45, termina em 3 de abril. Anote as duas datas.',
        },
        {
          kind: 'paragraph',
          text: 'Se o seu contrato anterior com a empresa era por prazo determinado e ela contrata você de novo, com prazo, em menos de seis meses, o novo contrato em regra vale como indeterminado. A lei abre exceção quando o fim do anterior dependia de serviços especializados ou de certos acontecimentos.',
          sourceIds: ['clt'],
        },
      ],
    },
    {
      id: 'direitos',
      title: 'O que já vale no primeiro dia',
      symptom: 'Disseram que a carteira só é assinada depois da experiência.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Isso não existe. A anotação tem prazo de cinco dias úteis desde a admissão, e a experiência aparece nela. Veja no aplicativo Carteira de Trabalho Digital.',
          sourceIds: ['clt'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Salário combinado e horas extras.',
            'FGTS depositado todo mês.',
            '13º e férias proporcionais no acerto.',
            'Vale-transporte, se você precisa.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'O plano de saúde pode ter carência ou começar só depois. Pergunte, porque isso depende da empresa e do plano.',
        },
      ],
    },
    {
      id: 'antes',
      title: 'Sair antes do fim',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Se a empresa dispensa sem justa causa antes da data, paga metade da remuneração que você receberia até o fim.',
          sourceIds: ['clt'],
        },
        {
          kind: 'example',
          title: 'Dispensa no dia 60 de um contrato de 90',
          text: 'Salário: R$ 2.400, ou R$ 80 por dia\nDias que faltavam: 30, ou R$ 2.400\nIndenização: metade, R$ 1.200\nMais saldo de salário, 13º e férias proporcionais com um terço.',
          why: 'A regra muda se o contrato permite que os dois lados encerrem antes. Leia essa cláusula.',
        },
        {
          kind: 'paragraph',
          text: 'Se é você quem sai, a empresa pode cobrar o prejuízo que a saída causou, até o mesmo limite. Na prática, avise cedo e negocie: muitas liberam.',
          sourceIds: ['clt'],
        },
      ],
    },
    {
      id: 'avaliar',
      title: 'Peça retorno antes da data',
      symptom: 'Faltam cinco dias e ninguém falou nada.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Marque uma conversa por volta do dia 30 e outra uma semana antes do fim.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'O que está bom e devo continuar?',
            'O que precisa mudar até o dia tal?',
            'Quem decide sobre a efetivação e quando?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Se surgir uma crítica, combine um exemplo do que seria o certo e mostre o resultado dias depois.',
        },
      ],
      action: {
        label: 'Registrar o que você já entregou',
        href: '/signup',
        note: 'Anote números das primeiras semanas. Servem para a conversa e para o currículo, se não der certo.',
        signedIn: true,
      },
    },
    {
      id: 'fim',
      title: 'Não fui efetivado',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A empresa não precisa explicar o motivo no fim do prazo, mas você pode perguntar. Peça o acerto por escrito e confira se os depósitos do FGTS caíram.',
        },
        {
          kind: 'paragraph',
          text: 'No currículo, três meses podem entrar com uma linha simples: “Contrato de experiência, jan. a abr. 2027”. Se houver algo a contar, conte. Se não, deixe de fora e explique se perguntarem.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Tenho seguro-desemprego se não me efetivarem?',
      answer:
        'O fim normal de um contrato com prazo não é dispensa sem justa causa, então em regra não.',
    },
    {
      question: 'Posso ser dispensada grávida na experiência?',
      answer:
        'O tema tem decisões dos tribunais a favor da gestante e detalhes que mudam o caso. Procure o sindicato antes de assinar a saída.',
    },
    {
      question: 'Experiência e estágio são iguais?',
      answer: 'Não. O estágio tem lei própria e não cria vínculo de emprego.',
    },
    {
      question: 'A empresa pode fazer experiência de 30 + 30 + 30?',
      answer: 'Não. Só cabe uma prorrogação.',
    },
  ],
  sources: [
    {
      id: 'clt',
      title: 'CLT, artigos 29, 445, 451, 452, 479 e 480',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
  ],
  related: ['perguntas-para-fazer-ao-recrutador', 'aviso-previo', 'nao-consigo-emprego'],
  queries: [
    'periodo de experiência clt',
    'periodo de experiência 45 dias',
    'período de experiência no trabalho',
    'contrato de experiência',
  ],
};
