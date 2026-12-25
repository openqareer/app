import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_PEDIDO_DEMISSAO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'pedido-de-demissao',
  title: 'Pedido de demissão: carta, aviso e o que você recebe',
  description:
    'Pedido de demissão sem erro: modelo de carta, aviso prévio de 30 dias, o que entra na rescisão, o que se perde e em que ordem falar com a empresa.',
  h1: 'Pedido de demissão: carta, aviso e o que você recebe',
  crumb: 'Pedido de demissão',
  eyebrow: 'Saída do emprego',
  lead: 'No pedido de demissão, uma carta de três linhas resolve a forma. O que pesa no bolso é o aviso e os direitos que você perde.',
  short: {
    text: 'Só peça demissão com a proposta nova por escrito. Avise o gestor, entregue a carta datada e fique com uma via assinada. O aviso é de 30 dias, e a empresa pode descontar os dias que você não cumprir. Você recebe salário, 13º proporcional e férias com um terço. Não saca o FGTS nem tem seguro-desemprego.',
    table: {
      caption: 'Pedido e dispensa, lado a lado',
      head: ['Verba', 'Você pede', 'Dispensa sem justa causa'],
      rows: [
        ['Saldo de salário', 'Sim', 'Sim'],
        ['13º proporcional', 'Sim', 'Sim'],
        ['Férias e um terço', 'Sim', 'Sim'],
        ['Multa de 40% do FGTS', 'Não', 'Sim'],
        ['Saque do FGTS', 'Não', 'Sim, em regra'],
        ['Seguro-desemprego', 'Não', 'Se cumprir os requisitos'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Confirmar a próxima vaga antes de sair',
    href: '/signup',
    note: 'Acompanhe as vagas em andamento enquanto você ainda está empregado.',
    signedIn: true,
  },
  sections: [
    {
      id: 'carta',
      title: 'A carta, em três linhas',
      blocks: [
        {
          kind: 'example',
          title: 'Modelo de pedido de demissão',
          text: 'Contagem, 11 de janeiro de 2027.\n\nÀ Metalúrgica Horizonte Ltda.\n\nPeço demissão do cargo de assistente fiscal. Cumprirei o aviso prévio de 30 dias, com último dia em 10 de fevereiro de 2027.\n\nBruno Tavares\n\nRecebido em ___/___/___ por ____________',
          why: 'Cargo, data e aviso. O motivo não é obrigatório, e a linha de recebimento protege você.',
        },
        {
          kind: 'paragraph',
          text: 'Se precisa sair antes, troque a segunda frase: “Solicito a dispensa do cumprimento do aviso prévio”. A empresa pode aceitar ou não. Peça a resposta por escrito.',
        },
      ],
    },
    {
      id: 'aviso',
      title: 'O aviso prévio de quem pede',
      symptom: 'A empresa nova quer você em dez dias.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Quem recebe por mês precisa avisar com 30 dias. Se você não cumpre, a CLT permite que o empregador desconte o salário desse período.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'Os três dias a mais por ano de casa existem para proteger o empregado, e decisões do TST dizem que a empresa não pode exigi-los de quem pede demissão. Há julgados em outro sentido, então fale com o sindicato se cobrarem 45 dias de você.',
        },
        {
          kind: 'paragraph',
          text: 'Conte à empresa nova a data real. Um mês de aviso é rotina para qualquer RH.',
        },
      ],
    },
    {
      id: 'receber',
      title: 'O que entra na rescisão',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A empresa tem dez dias, contados do fim do contrato, para pagar e entregar os documentos. O recibo precisa mostrar cada verba separada.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'Mesmo com menos de um ano de casa você recebe férias proporcionais: o Tribunal Superior do Trabalho reafirmou isso em 2025 como tese obrigatória.',
          sourceIds: ['tst'],
        },
        {
          kind: 'example',
          title: 'A conta de quem ganha R$ 3.000 e sai em 10 de fevereiro',
          text: 'Saldo de 10 dias: R$ 1.000\n13º de janeiro: 1/12, R$ 250\nFérias de 7 meses: R$ 1.750\nUm terço das férias: R$ 583\nTotal bruto: R$ 3.583',
          why: 'Antes de INSS e imposto. Fevereiro não conta para o 13º porque teve menos de 15 dias trabalhados.',
        },
      ],
    },
    {
      id: 'fgts',
      title: 'FGTS e seguro-desemprego',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O dinheiro do FGTS continua na sua conta e rende, mas o pedido de demissão não está entre os motivos de saque. O seguro-desemprego é para quem foi dispensado sem justa causa.',
          sourceIds: ['fgts', 'seguro'],
        },
        {
          kind: 'paragraph',
          text: 'Se a empresa também quer encerrar, pergunte pela demissão por acordo, que libera parte do fundo.',
        },
        {
          kind: 'links',
          items: [{ label: 'Como funciona o acordo', href: '/pt-br/blog/demissao-por-acordo' }],
        },
      ],
    },
    {
      id: 'ordem',
      title: 'Em que ordem fazer',
      symptom: 'Você contou para os colegas antes do chefe.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Assine ou receba por escrito a proposta nova.',
            'Salve os seus contracheques e documentos pessoais, sem levar arquivo da empresa.',
            'Fale com o gestor, em particular.',
            'Entregue a carta ao RH no mesmo dia.',
            'Combine o que fica pronto e quem assume.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Se oferecerem aumento para você ficar, peça um dia. Pense no motivo que fez você procurar e se ele muda com o valor.',
        },
      ],
      action: {
        label: 'Atualizar o currículo com este emprego',
        href: '/signup',
        note: 'Registre resultados e números agora, enquanto eles ainda estão frescos na memória.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'Posso pedir demissão por WhatsApp?',
      answer:
        'Avisar por mensagem é comum, mas entregue a carta assinada. Ela evita discussão sobre a data.',
    },
    {
      question: 'A empresa pode recusar meu pedido?',
      answer: 'Não. Ela pode exigir o aviso ou descontá-lo, mas não obrigar você a ficar.',
    },
    {
      question: 'Me pressionaram a pedir demissão. E agora?',
      answer:
        'Não assine. Pedido sob pressão pode ser questionado. Guarde mensagens e procure o sindicato no mesmo dia.',
    },
    {
      question: 'Estou grávida e quero sair. Muda algo?',
      answer:
        'Você tem estabilidade, e a saída exige cuidado especial. Fale com o sindicato antes de assinar qualquer papel.',
    },
  ],
  sources: [
    {
      id: 'clt',
      title: 'CLT, artigos 477 e 487',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
    {
      id: 'tst',
      title: 'Novas teses vinculantes: férias proporcionais no pedido de demissão',
      publisher: 'Tribunal Superior do Trabalho',
      url: 'https://www.tst.jus.br/en/-/confira-as-novas-teses-vinculantes-firmadas-pelo-tst',
      date: '2026-12-21',
    },
    {
      id: 'fgts',
      title: 'Lei 8.036/1990, artigos 18 e 20',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm',
      date: '2026-12-21',
    },
    {
      id: 'seguro',
      title: 'Lei 7.998/1990, artigo 3º',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l7998.htm',
      date: '2026-12-21',
    },
  ],
  related: ['aviso-previo', 'demissao-por-acordo', 'contraproposta-salarial'],
  queries: [
    'pedido de demissão',
    'carta de demissão modelo',
    'pedido de demissão direitos',
    'pedido de demissão o que recebe',
  ],
};
