import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_PERGUNTAS_ENTREVISTA: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'perguntas-entrevista-de-emprego',
  title: 'Perguntas de entrevista de emprego e o que elas avaliam',
  description:
    'Perguntas de entrevista de emprego com respostas de exemplo: o que o RH e o gestor avaliam em cada uma, quais a lei não permite e como preparar cinco casos.',
  h1: 'Perguntas de entrevista de emprego e o que elas avaliam',
  crumb: 'Perguntas de entrevista',
  eyebrow: 'Entrevista',
  lead: 'As listas de perguntas de entrevista de emprego chegam a cem. Por trás delas há umas cinco dúvidas, e para cada dúvida serve um caso real seu.',
  short: {
    text: 'Prepare cinco casos: um problema que você resolveu, um erro, um conflito, uma meta e algo que aprendeu rápido. Quase toda pergunta cabe em um deles. O RH costuma checar motivo, salário e disponibilidade. O gestor quer saber se você faz o trabalho. Perguntas sobre gravidez e planos de família não têm lugar ali.',
    table: {
      caption: 'O que cada um quer saber',
      head: ['Quem pergunta', 'O que está avaliando'],
      rows: [
        ['RH', 'Por que saiu, quanto quer, quando pode começar'],
        ['Gestor', 'Se você resolve o problema do time'],
        ['Futuro colega', 'Se dá para trabalhar com você'],
        ['Diretor', 'Se você entende o negócio'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Praticar com perguntas da sua vaga',
    href: '/signup',
    note: 'O treino com IA, disponível nos planos pagos, faz perguntas a partir do anúncio que você escolheu.',
    signedIn: true,
  },
  sections: [
    {
      id: 'casos',
      title: 'Cinco casos que respondem quase tudo',
      blocks: [
        {
          kind: 'table',
          caption: 'Casos e perguntas',
          head: ['Caso', 'Perguntas que ele responde'],
          rows: [
            ['Problema resolvido', 'Qual foi seu maior resultado? Por que você?'],
            ['Erro', 'Conte uma falha. O que faria diferente?'],
            ['Conflito', 'Como lida com colega difícil?'],
            ['Meta', 'Já trabalhou sob pressão?'],
            ['Aprendizado rápido', 'Nunca usou nosso sistema. E aí?'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Escreva cada caso em quatro linhas e treine em voz alta. O mesmo caso serve para duas perguntas, só muda a parte em que você demora mais.',
        },
      ],
    },
    {
      id: 'respostas',
      title: 'Respostas que funcionam, com exemplo',
      symptom: '“Conte sobre um erro.” E você diz que não lembra de nenhum.',
      blocks: [
        {
          kind: 'example',
          title: 'Um erro, contado do jeito certo',
          text: 'No meu segundo mês no restaurante eu fechei o pedido de carne sem olhar a reserva de um evento. Faltou picanha no sábado. Liguei para outro fornecedor, paguei mais caro e avisei o dono na hora. Desde então o pedido só sai depois que confiro a agenda da semana, e nunca mais faltou.',
          why: 'O erro é real, tem consequência e termina com uma mudança que dá para verificar.',
        },
        {
          kind: 'example',
          title: 'Por que você saiu?',
          text: 'A empresa perdeu o contrato do hospital e cortou o turno da noite inteiro. Posso passar o contato da minha supervisora.',
          why: 'Duas frases, sem drama, com uma prova oferecida.',
        },
        {
          kind: 'paragraph',
          text: 'Se você foi demitido por desempenho, diga o que não funcionou e o que mudou. Inventar outra versão sai caro quando ligam para a referência.',
        },
      ],
    },
    {
      id: 'por-que',
      title: '“Por que quer trabalhar aqui?”',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Leia três coisas antes: o site, uma notícia recente e do que os clientes reclamam. Escolha uma e ligue ao seu trabalho: “Vi que abriram o centro de distribuição de Feira de Santana. Eu participei da abertura de um parecido e sei onde costuma dar problema”.',
        },
      ],
      action: {
        label: 'Entender o que a vaga pede',
        href: '/signup',
        note: 'O serviço separa requisitos obrigatórios e desejáveis e mostra o que você já comprova.',
        signedIn: true,
      },
    },
    {
      id: 'proibidas',
      title: 'Perguntas que você não precisa responder',
      symptom: '“Pretende ter filhos?”',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A Lei 9.029 trata como crime exigir teste, atestado ou declaração sobre gravidez ou esterilização. A CLT proíbe recusar emprego por sexo, idade, cor, situação familiar ou gravidez, salvo quando a natureza da atividade for notória e publicamente incompatível.',
          sourceIds: ['lei9029', 'clt'],
        },
        {
          kind: 'paragraph',
          text: 'Se perguntarem mesmo assim, você escolhe. Dá para devolver com calma: “Isso muda algo na rotina da vaga? Tenho disponibilidade para o horário que vocês pediram”. Anote quem perguntou e quando, caso queira levar ao sindicato ou ao Ministério Público do Trabalho.',
        },
      ],
    },
    {
      id: 'dia',
      title: 'No dia',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Releia o anúncio e os cinco casos, sem estudar coisa nova.',
            'Chegue dez minutos antes ou entre na chamada cinco minutos antes.',
            'Leve o currículo impresso e o nome de quem vai receber você.',
            'Se não souber algo, diga que não sabe e como descobriria.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'O que perguntar no fim',
              href: '/pt-br/blog/perguntas-para-fazer-ao-recrutador',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Quantas perguntas costumam fazer?',
      answer:
        'Em 40 minutos, entre seis e dez. Respostas de até dois minutos deixam espaço para conversa.',
    },
    {
      question: 'Posso levar anotações?',
      answer: 'Pode. Uma folha com perguntas e dados é vista como preparo.',
    },
    {
      question: 'Como responder “onde se vê em cinco anos”?',
      answer:
        'Fale do tipo de trabalho que quer fazer, sem prometer cargo. “Quero estar cuidando de obras maiores” é suficiente.',
    },
    {
      question: 'O que vestir?',
      answer: 'Um grau acima do que se usa no dia a dia da função. Na dúvida, pergunte ao RH.',
    },
  ],
  sources: [
    {
      id: 'lei9029',
      title: 'Lei 9.029/1995, artigos 1º e 2º',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l9029.htm',
      date: '2026-12-21',
    },
    {
      id: 'clt',
      title: 'CLT, artigo 373-A: vedações na contratação',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
  ],
  related: ['fale-sobre-voce', 'pontos-fortes-e-fracos', 'perguntas-para-fazer-ao-recrutador'],
  queries: [
    'entrevista de emprego perguntas e respostas',
    'entrevista de emprego perguntas mais frequentes',
    'entrevista de emprego perguntas',
  ],
};
