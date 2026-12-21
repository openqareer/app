import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_CONTRAPROPOSTA: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'contraproposta-salarial',
  title: 'Contraproposta salarial: como pedir e o que escrever',
  description:
    'Contraproposta salarial passo a passo: como comparar salário, VR, VT, PLR e plano de saúde, que valor pedir e três mensagens prontas para adaptar.',
  h1: 'Contraproposta salarial: como pedir e o que escrever',
  crumb: 'Contraproposta',
  eyebrow: 'Propostas',
  lead: 'A empresa já escolheu você. É o momento em que um pedido bem explicado custa menos, desde que seja um pedido só.',
  short: {
    text: 'Agradeça, peça a proposta por escrito e um ou dois dias para ler. Compare o pacote inteiro, incluindo benefícios. Volte com um valor, uma razão ligada ao trabalho e a disposição de fechar. Se o salário não sobe, negocie revisão em seis meses, dias remotos ou data de início.',
    table: {
      caption: 'O que perguntar sobre cada item',
      head: ['Item', 'Pergunta'],
      rows: [
        ['Salário', 'É bruto? Há reajuste na data-base?'],
        ['VR ou VA', 'Valor por dia ou por mês? Continua nas férias?'],
        ['Plano de saúde', 'Há coparticipação? Quanto custa por dependente?'],
        ['PLR', 'Quanto pagou nos dois últimos anos?'],
        ['Transporte', 'VT, fretado, estacionamento?'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
  primaryAction: {
    label: 'Chegar à negociação com alternativas',
    href: '/signup',
    note: 'Quem tem outras conversas em andamento negocia com mais calma. Veja vagas próximas do seu perfil.',
    signedIn: true,
  },
  sections: [
    {
      id: 'pacote',
      title: 'Compare o pacote, não só o salário',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Uma vaga paga R$ 6.200 com VR de R$ 1.000 e plano sem desconto. Outra paga R$ 6.800 com VR de R$ 450 e R$ 380 de plano por mês. A segunda parece maior e deixa menos dinheiro no fim do mês.',
        },
        {
          kind: 'paragraph',
          text: 'O vale-transporte pode descontar até 6% do salário básico, e a empresa cobre o que passar disso. Para quem ganha mais e mora perto, às vezes nem vale pedir.',
          sourceIds: ['vt'],
        },
        {
          kind: 'paragraph',
          text: 'PLR depende de acordo e de resultado, e a lei diz que ela não substitui a remuneração. Trate como bônus: some metade do que foi pago no ano anterior, ou zero se ninguém souber dizer.',
          sourceIds: ['plr'],
        },
      ],
    },
    {
      id: 'valor',
      title: 'Que número pedir',
      symptom: 'Você quer mais, mas não sabe quanto.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escreva o mínimo que faz você aceitar.',
            'Veja o que vagas do mesmo cargo e cidade estão oferecendo.',
            'Peça algo entre 5% e 15% acima da proposta, se a vaga comporta.',
            'Prepare uma razão que tenha a ver com o trabalho.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Os percentuais são uma referência prática, não uma regra. Se a proposta está muito abaixo do mercado, mostre os anúncios. Se já está no topo, peça outra coisa.',
        },
        {
          kind: 'paragraph',
          text: 'Aluguel e escola dos filhos explicam por que você precisa, mas não por que a empresa deveria pagar. Certificação que a vaga exige, carteira de clientes e experiência com o sistema deles, sim.',
        },
      ],
    },
    {
      id: 'mensagens',
      title: 'Três mensagens para adaptar',
      symptom: 'Você digitou e apagou cinco vezes.',
      blocks: [
        {
          kind: 'example',
          title: 'Pedir salário maior',
          text: 'Oi, Camila. Obrigado pela proposta, quero muito trabalhar com vocês. Comparando com vagas de coordenação de qualidade em Joinville e considerando que já conduzi duas auditorias ISO 9001, eu fecho em R$ 8.900. Consegue ver com o Ricardo? Se der, assino ainda esta semana.',
          why: 'Um valor, uma razão e o que acontece se a resposta for sim.',
        },
        {
          kind: 'example',
          title: 'Trocar salário por outra coisa',
          text: 'Entendi que o salário está no limite da faixa. Então proponho manter os R$ 5.400 e registrar por escrito uma revisão em seis meses, com as metas que combinarmos no primeiro mês. Funciona para vocês?',
          why: 'Aceita o limite e pede algo que o gestor pode aprovar.',
        },
        {
          kind: 'example',
          title: 'Ganhar tempo com outra oferta na mesa',
          text: 'Recebi outra proposta com resposta até sexta. A de vocês é a minha preferida. Conseguem me mandar os números até quinta?',
          why: 'Só use se for verdade. Pode pedirem para ver.',
        },
      ],
    },
    {
      id: 'conversa',
      title: 'Se for por telefone',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Diga o número e pare de falar. O silêncio incomoda, e muita gente baixa o próprio pedido antes de ouvir a resposta. Se vier um “vou ver”, combine o dia do retorno.',
        },
      ],
      action: {
        label: 'Treinar a conversa com o recrutador',
        href: '/signup',
        note: 'A simulação com IA está nos planos pagos. Ela serve para praticar a fala, sem prever a resposta da empresa.',
        signedIn: true,
      },
    },
    {
      id: 'fechar',
      title: 'Quando parar e registrar',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Uma rodada, no máximo duas. Depois disso o clima azeda. Quando fechar, peça tudo por escrito: cargo, salário, benefícios, regime, data de início e o que mais foi prometido.',
        },
        {
          kind: 'paragraph',
          text: 'Só peça demissão depois disso. Promessa por telefone não segura ninguém quando a vaga é cancelada.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Pretensão no começo do processo',
              href: '/pt-br/blog/pretensao-salarial-o-que-responder',
            },
            { label: 'Comparar CLT e PJ', href: '/pt-br/blog/clt-ou-pj' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Posso perder a vaga por negociar?',
      answer:
        'Com um pedido educado, é raro. O risco cresce com ultimato, valor muito fora da faixa ou várias rodadas.',
    },
    {
      question: 'Meu chefe atual fez contraproposta. Aceito?',
      answer:
        'Pense no motivo de você ter procurado. Se era dinheiro, pode resolver. Se era o gestor ou a falta de futuro, volta em poucos meses.',
    },
    {
      question: 'Preciso dizer quanto ganho hoje?',
      answer:
        'Você pode responder com a sua faixa para esta vaga. Se decidir falar, diga o valor real.',
    },
    {
      question: 'E no primeiro emprego?',
      answer:
        'Dá para perguntar se há margem. Se não houver, negocie horário compatível com o estudo.',
    },
  ],
  sources: [
    {
      id: 'vt',
      title: 'Lei 7.418/1985: vale-transporte',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l7418.htm',
      date: '2026-12-21',
    },
    {
      id: 'plr',
      title: 'Lei 10.101/2000: participação nos lucros ou resultados',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l10101.htm',
      date: '2026-12-21',
    },
  ],
  related: ['pretensao-salarial-o-que-responder', 'clt-ou-pj', 'recusar-proposta-de-emprego'],
  queries: [
    'contraproposta salarial',
    'exemplo de contraproposta salarial',
    'modelo de contraproposta salarial',
    'fazer contraproposta salarial',
  ],
};
