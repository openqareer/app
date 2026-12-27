import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_PERGUNTAS_RECRUTADOR: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'perguntas-para-fazer-ao-recrutador',
  title: 'O que perguntar ao recrutador no fim da entrevista',
  description:
    'Perguntas para fazer ao recrutador e ao gestor no fim da entrevista: sobre o trabalho, o time, contrato e modelo híbrido, e como ler as respostas.',
  h1: 'O que perguntar ao recrutador no fim da entrevista',
  crumb: 'Perguntas ao recrutador',
  eyebrow: 'Entrevista',
  lead: 'Quando ouve “Você tem alguma pergunta?”, é a sua vez de entrevistar. Duas boas perguntas para o recrutador e o gestor podem evitar um emprego que só dura três meses.',
  short: {
    text: 'Leve cinco perguntas e faça duas ou três. Ao gestor, pergunte o que precisa estar pronto nos primeiros meses e por que a vaga abriu. Ao RH, pergunte regime, benefícios, dias presenciais e próximos passos. Não pergunte o que está no site. Anote as respostas para comparar depois.',
    table: {
      caption: 'Para quem perguntar o quê',
      head: ['Pessoa', 'Assunto'],
      rows: [
        ['RH', 'Regime, faixa, benefícios, prazo do processo'],
        ['Gestor', 'Prioridades, avaliação, rotina'],
        ['Colega de time', 'Horário real, ferramentas, quem ajuda'],
        ['Dono da empresa pequena', 'Quem manda no quê, pagamento em dia'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Guardar o que você ouviu em cada processo',
    href: '/signup',
    note: 'Anote respostas, prazos e contatos por vaga para comparar propostas depois.',
    signedIn: true,
  },
  sections: [
    {
      id: 'gestor',
      title: 'Perguntas para quem vai ser seu chefe',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'O que precisa estar funcionando daqui a três meses?',
            'A vaga é nova ou alguém saiu?',
            'Como você percebe que uma pessoa está indo bem aqui?',
            'Qual é a parte mais chata deste trabalho?',
            'Quem decide quando o time discorda?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'A quarta faz a pessoa sair do discurso. Se ela responde rápido e com detalhe, conhece o trabalho. Se diz que não há parte chata, pergunte a mesma coisa a um colega.',
        },
      ],
    },
    {
      id: 'rh',
      title: 'Perguntas de contrato, sem constrangimento',
      symptom: 'Você só descobriu que era PJ na hora de assinar.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'É CLT, PJ, temporário ou estágio?',
            'Quantos dias presenciais, e em qual endereço?',
            'O plano de saúde começa quando e cobre dependentes?',
            'Existe banco de horas ou pagam hora extra?',
            'Quantas etapas faltam e até quando decidem?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Na CLT, a carteira precisa ser anotada em até cinco dias úteis, com data de admissão e remuneração. Se falarem em “registrar depois da experiência”, já tem um problema aí: o contrato de experiência também é registrado.',
          sourceIds: ['clt'],
        },
      ],
    },
    {
      id: 'ler',
      title: 'Como ler as respostas',
      blocks: [
        {
          kind: 'table',
          caption: 'Sinais e perguntas seguintes',
          head: ['Você ouviu', 'Pergunte também'],
          rows: [
            ['Aqui somos uma família', 'Que horas o pessoal costuma sair?'],
            ['Precisamos de alguém resiliente', 'O que aconteceu com quem estava antes?'],
            ['O escopo está sendo definido', 'O que eu faria na primeira semana?'],
            ['O salário depende de você', 'Quanto é a parte fixa?'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Uma resposta estranha pode ser nervosismo. Três respostas estranhas são informação.',
        },
      ],
    },
    {
      id: 'duvida',
      title: 'Já responderam tudo. E agora?',
      symptom: 'Deu branco e você disse “não, está tudo claro”.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Volte a algo da conversa: “Você falou da troca de sistema em março. Quem está cuidando disso e onde essa vaga entra?”. Mostra que você ouviu, e a resposta costuma ser melhor que a de qualquer pergunta pronta.',
        },
      ],
      action: {
        label: 'Preparar perguntas a partir do anúncio',
        href: '/signup',
        note: 'A leitura da vaga mostra o que o texto não informa, como faixa, regime ou modelo de trabalho.',
        signedIn: true,
      },
    },
    {
      id: 'salario',
      title: 'Quando falar de salário',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Se ninguém falou até o fim da primeira conversa com o RH, pergunte você: “Qual é a faixa prevista para a vaga?”. Poupa duas etapas dos dois lados. Com o gestor técnico, deixe para quando ele puxar o assunto.',
        },
        {
          kind: 'paragraph',
          text: 'Feche com o próximo passo: “Quando posso esperar notícias?”. Anote o dia. É a partir dele que você cobra retorno.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Quando cobrar um retorno',
              href: '/pt-br/blog/processo-seletivo-em-andamento',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Quantas perguntas são demais?',
      answer: 'Se a pessoa olha o relógio, pare. Duas ou três cabem em cinco minutos.',
    },
    {
      question: 'Posso perguntar sobre férias?',
      answer:
        'Pode, depois que houver interesse claro. Numa vaga CLT, o direito já está na lei, então pergunte sobre emendas e recesso.',
    },
    {
      question: 'Vale mandar perguntas por e-mail depois?',
      answer:
        'Uma ou duas, junto com o agradecimento. Se for algo que muda a sua decisão, peça uma ligação.',
    },
    {
      question: 'É ruim não perguntar nada?',
      answer: 'Passa a impressão de pouco interesse e deixa você sem informação para decidir.',
    },
  ],
  sources: [
    {
      id: 'clt',
      title: 'CLT, artigo 29: anotação da carteira em cinco dias úteis',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
  ],
  related: ['perguntas-entrevista-de-emprego', 'contraproposta-salarial', 'periodo-de-experiencia'],
  queries: [
    'perguntas para fazer ao recrutador',
    'perguntas para fazer ao recrutador no final da entrevista',
    'perguntas para fazer ao recrutador na entrevista',
  ],
};
