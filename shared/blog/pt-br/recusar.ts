import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_RECUSAR_PROPOSTA: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'recusar-proposta-de-emprego',
  title: 'Como recusar uma proposta de emprego com educação',
  description:
    'Recusar proposta de emprego sem fechar a porta: quando avisar, o que dizer sobre o motivo, mensagens para WhatsApp e e-mail e o que fazer se você já aceitou.',
  h1: 'Como recusar uma proposta de emprego com educação',
  crumb: 'Recusar proposta',
  eyebrow: 'Propostas',
  lead: 'Quando você vai recusar uma proposta de emprego, do outro lado há alguém com uma vaga parada esperando você. Um “não” rápido e claro é lembrado com simpatia.',
  short: {
    text: 'Avise assim que decidir, de preferência no mesmo dia. Agradeça, diga que não vai seguir e dê um motivo curto, se quiser. Use o canal em que vocês já conversam. Não invente história nem deixe a pessoa esperando. Se o problema tem conserto, como o salário, negocie antes de recusar.',
    table: {
      caption: 'Recusar ou negociar?',
      head: ['O que incomoda', 'Melhor passo'],
      rows: [
        ['Salário um pouco abaixo', 'Fazer contraproposta'],
        ['Dias presenciais demais', 'Perguntar se há margem'],
        ['Função diferente da anunciada', 'Recusar, ou pedir outra vaga'],
        ['Desconfiança da empresa', 'Recusar'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Seguir com as vagas que fazem sentido',
    href: '/signup',
    note: 'Marque o que não serviu nesta e filtre as próximas por salário, modelo e cidade.',
    signedIn: true,
  },
  sections: [
    {
      id: 'decidir',
      title: 'Antes de dizer não',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Escreva em uma linha o motivo. Se for algo que a empresa pode mudar, pergunte uma vez. Se for o gestor, o trabalho em si ou um mau pressentimento com fatos por trás, não adianta negociar o salário.',
        },
        {
          kind: 'paragraph',
          text: 'Se você só está esperando outra resposta, peça prazo com data: “Consigo responder até quinta às 18h?”. Pedir prazo é normal. Sumir não é.',
        },
      ],
    },
    {
      id: 'mensagens',
      title: 'Mensagens para copiar e mudar',
      symptom: 'A recrutadora mandou WhatsApp e você está há dois dias sem responder.',
      blocks: [
        {
          kind: 'example',
          title: 'WhatsApp, motivo curto',
          text: 'Oi, Tatiane, bom dia! Pensei bastante e decidi não seguir com a proposta. Vou ficar numa empresa mais perto de casa, por causa da escola da minha filha. Obrigada pela atenção de vocês, gostei muito da conversa com o Jorge.',
          why: 'Resposta em quatro frases, sem pedido de desculpa repetido.',
        },
        {
          kind: 'example',
          title: 'E-mail, sem dizer o motivo',
          text: 'Assunto: Proposta de analista de custos\n\nOlá, Henrique.\nAgradeço a proposta e o tempo da equipe. Depois de avaliar, decidi não aceitar.\nEspero que encontrem logo a pessoa certa.\nLuciana Prado',
          why: 'Formal e completo. O motivo é opcional.',
        },
        {
          kind: 'example',
          title: 'Deixar a porta aberta',
          text: 'Neste momento não consigo aceitar três dias em Barueri. Se abrir algo híbrido com um dia, ou na unidade de Osasco, me chama? A parte de custos industriais me interessa de verdade.',
          why: 'Diz exatamente o que faria a resposta mudar.',
        },
      ],
    },
    {
      id: 'motivo',
      title: 'Quanto explicar',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Uma frase. “Aceitei outra proposta” é suficiente, e ninguém precisa saber de quem nem por quanto. Se o motivo é o jeito como trataram você na entrevista, dá para dizer com fatos: “A entrevista foi remarcada três vezes no mesmo dia, e isso pesou”.',
        },
        {
          kind: 'compare',
          weak: 'Infelizmente, por motivos alheios à minha vontade, não poderei no momento.',
          strong: 'Decidi ficar no meu emprego atual. Obrigado pela oportunidade.',
        },
      ],
    },
    {
      id: 'aceitei',
      title: 'Já aceitei e mudei de ideia',
      symptom: 'Você disse sim na terça e na quinta veio uma oferta melhor.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ligue no mesmo dia e depois confirme por escrito. Peça desculpas uma vez e não negocie com as duas ao mesmo tempo.',
        },
        {
          kind: 'paragraph',
          text: 'Pelo Código Civil, a proposta de contrato obriga quem a fez, com exceções. Desistir antes de começar raramente vira processo contra o candidato, mas, se você já assinou contrato, recebeu ajuda de mudança ou fez a empresa gastar com você, leia o documento e consulte um advogado.',
          sourceIds: ['cc'],
        },
        {
          kind: 'paragraph',
          text: 'Já começou a trabalhar? Aí é pedido de demissão, com as regras do contrato de experiência.',
        },
      ],
      action: {
        label: 'Reler a vaga antes de responder',
        href: '/signup',
        note: 'Volte ao anúncio e confira o que ele dizia sobre regime, salário e local.',
        signedIn: true,
      },
    },
    {
      id: 'seguro',
      title: 'Se você recebe seguro-desemprego',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A lei manda cancelar o benefício quando o trabalhador desempregado recusa outro emprego condizente com a sua qualificação registrada ou declarada e com a sua remuneração anterior. Antes de dizer não, compare a proposta com esses dois pontos.',
          sourceIds: ['lei'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Como fazer uma contraproposta', href: '/pt-br/blog/contraproposta-salarial' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Posso recusar por telefone?',
      answer: 'Pode, e é gentil se vocês conversaram bastante. Mande depois uma linha por escrito.',
    },
    {
      question: 'Devo indicar outra pessoa?',
      answer: 'Só se ela topar antes. Uma boa indicação ajuda os três.',
    },
    {
      question: 'Vão me chamar de novo no futuro?',
      answer: 'Muitas vezes sim. Recrutador muda de empresa e leva os contatos.',
    },
    {
      question: 'Recusei e me arrependi. O que faço?',
      answer:
        'Escreva logo, com sinceridade, e pergunte se a vaga ainda está aberta. Se já chamaram outra pessoa, agradeça e siga.',
    },
  ],
  sources: [
    {
      id: 'cc',
      title: 'Código Civil, artigo 427: proposta de contrato',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm',
      date: '2026-12-21',
    },
    {
      id: 'lei',
      title: 'Lei 7.998/1990, artigo 8º: cancelamento do seguro-desemprego',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l7998.htm',
      date: '2026-12-21',
    },
  ],
  related: ['contraproposta-salarial', 'clt-ou-pj', 'processo-seletivo-em-andamento'],
  queries: [
    'recusar proposta de emprego',
    'resposta para recusar proposta de emprego',
    'frases para recusar proposta de emprego',
    'recusar proposta de emprego exemplo',
  ],
};
