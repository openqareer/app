import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_DEMISSAO_ACORDO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'demissao-por-acordo',
  title: 'Demissão por acordo: o que muda em relação ao pedido',
  description:
    'Demissão por acordo na CLT: metade do aviso indenizado, multa de 20% e saque de até 80% do FGTS, sem seguro-desemprego. Veja a conta e quando compensa.',
  h1: 'Demissão por acordo: o que muda em relação ao pedido',
  crumb: 'Demissão por acordo',
  eyebrow: 'Saída do emprego',
  lead: 'A demissão por acordo é o meio-termo legal entre pedir demissão e ser dispensado. Ela só funciona quando os dois lados querem encerrar.',
  short: {
    text: 'No acordo, você recebe metade do aviso indenizado e multa de 20% sobre o FGTS, e pode sacar até 80% do saldo. As outras verbas vêm inteiras. Não há seguro-desemprego. Compensa para quem já ia sair e tem saldo no fundo. Para quem seria dispensado de qualquer forma, é perda.',
    table: {
      caption: 'Três saídas comparadas',
      head: ['Item', 'Pedido', 'Acordo', 'Dispensa'],
      rows: [
        ['Multa do FGTS', 'Não', '20%', '40%'],
        ['Saque do FGTS', 'Não', 'Até 80%', 'Tudo, em regra'],
        ['Aviso indenizado', 'Não', 'Metade', 'Inteiro'],
        ['Seguro-desemprego', 'Não', 'Não', 'Se cumprir os requisitos'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Planejar a saída com vagas em vista',
    href: '/signup',
    note: 'Sem seguro-desemprego, o tempo até o próximo salário pesa mais. Veja o que está aberto na sua área.',
    signedIn: true,
  },
  sections: [
    {
      id: 'lei',
      title: 'O que diz a CLT',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O artigo 484-A permite encerrar o contrato por acordo entre empregado e empregador. O aviso, se indenizado, e a indenização do FGTS são pagos pela metade. As demais verbas são devidas por inteiro. O saque fica limitado a 80% dos depósitos, e a lei exclui o seguro-desemprego.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'É diferente do “acordo” antigo, em que a empresa simulava uma dispensa e o empregado devolvia a multa. Isso é fraude contra o FGTS e o seguro-desemprego, com risco para os dois.',
        },
      ],
    },
    {
      id: 'conta',
      title: 'A conta com números',
      symptom: 'O RH falou em “acordo” e você não sabe se é bom.',
      blocks: [
        {
          kind: 'example',
          title: 'Quem tem R$ 20.000 de saldo e ganha R$ 4.000',
          text: 'Pedido de demissão: nada do FGTS agora.\nAcordo: multa de R$ 4.000 + saque de R$ 16.000. Se o aviso de 30 dias for indenizado, mais R$ 2.000.\nDispensa: multa de R$ 8.000 + saque de R$ 20.000 + aviso de R$ 4.000 + possível seguro-desemprego.',
          why: 'Considera que nunca houve saque. Os 20% que ficam no acordo continuam na conta em seu nome.',
        },
        {
          kind: 'paragraph',
          text: 'Salário do mês, 13º proporcional e férias com um terço são iguais nas três colunas, então ficaram fora.',
        },
        {
          kind: 'paragraph',
          text: 'Aderiu ao saque-aniversário? A lei tira dessa modalidade o saque do saldo na dispensa e no acordo. Você recebe a multa, mas o saldo fica para as datas do calendário. Confira a sua opção no aplicativo do FGTS antes de negociar.',
          sourceIds: ['fgts'],
        },
      ],
    },
    {
      id: 'propor',
      title: 'Como propor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Escolha um momento em que a sua saída também resolva algo para a empresa: reestruturação, fim de projeto, mudança de cidade.',
        },
        {
          kind: 'example',
          title: 'Uma forma de abrir a conversa',
          text: 'Fernanda, surgiu a chance de voltar para Natal em março e quero sair sem deixar o fechamento na mão. A empresa aceitaria encerrar por acordo, pelo artigo 484-A? Eu fico até o dia 28 e treino quem assumir.',
          why: 'Mostra o que a empresa ganha e cita a regra que o RH vai procurar.',
        },
        { kind: 'paragraph', text: 'Ela pode dizer não. Ninguém é obrigado a aceitar, nem você.' },
      ],
    },
    {
      id: 'cuidado',
      title: 'Quando não aceitar',
      symptom: 'Chamaram você numa sala e pediram para assinar na hora.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Você não queria sair e a proposta partiu deles com pressa.',
            'Você está em período de estabilidade, como gestação ou após acidente de trabalho.',
            'Querem que você devolva dinheiro por fora.',
            'O documento não traz o valor de cada verba.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Diga: “Preciso ler com calma e respondo amanhã”. Leve ao sindicato ou a um advogado. Quem seria dispensado perde metade da multa e o seguro-desemprego ao assinar um acordo.',
        },
      ],
      action: {
        label: 'Listar o que falta para se candidatar',
        href: '/signup',
        note: 'Currículo, referências e vagas ficam organizados antes do último dia.',
        signedIn: true,
      },
    },
    {
      id: 'papel',
      title: 'O que precisa estar escrito',
      blocks: [
        {
          kind: 'checklist',
          title: 'Antes de assinar',
          items: [
            'O termo cita o acordo entre as partes.',
            'A data do fim do contrato está certa.',
            'A multa de 20% aparece com o valor.',
            'O aviso está identificado como trabalhado ou indenizado.',
            'Você ficou com uma via.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Preciso de advogado ou sindicato?',
      answer:
        'A lei não exige, mas uma consulta antes de assinar custa pouco perto do que está em jogo.',
    },
    {
      question: 'O acordo aparece na carteira de trabalho?',
      answer:
        'Fica registrada a data de saída. O motivo não deve ser anotado de forma que prejudique você.',
    },
    {
      question: 'Posso voltar para a mesma empresa?',
      answer: 'Pode, em geral. Recontratação logo depois costuma chamar a atenção da fiscalização.',
    },
    {
      question: 'O acordo vale para contrato de experiência?',
      answer:
        'O contrato já tem data para acabar, então quase nunca faz sentido. Veja antes quanto falta para o fim.',
    },
  ],
  sources: [
    {
      id: 'clt',
      title: 'CLT, artigo 484-A',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
    {
      id: 'fgts',
      title: 'Lei 8.036/1990, artigos 18, 20 e 20-A',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm',
      date: '2026-12-21',
    },
  ],
  related: ['pedido-de-demissao', 'aviso-previo', 'seguro-desemprego-e-busca'],
  queries: [
    'acordo trabalhista para demissão',
    'acordo trabalhista como funciona',
    'demissão por acordo',
  ],
};
