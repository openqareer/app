import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_CURRICULO_IA: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'curriculo-com-ia',
  title: 'Currículo com IA: como usar sem inventar experiência',
  description:
    'Currículo com IA sem mentira: que fatos dar ao ChatGPT, um prompt pronto para copiar, o que tirar da resposta e que dados pessoais não colar na conversa.',
  h1: 'Currículo com IA: como usar sem inventar experiência',
  crumb: 'Currículo com IA',
  eyebrow: 'Currículo',
  lead: 'A IA escreve bem sobre qualquer coisa, inclusive sobre o que você nunca fez. No currículo com IA, o seu trabalho é dar os fatos e cortar o resto.',
  short: {
    text: 'Escreva primeiro os fatos: cargo, período, tarefas, números e ferramentas. Dê isso à IA junto com o anúncio e proíba qualquer informação nova. Confira linha por linha e apague o que você não saberia explicar numa entrevista. Não cole CPF, endereço nem dados de clientes.',
    table: {
      caption: 'Para que a IA serve e para que não serve',
      head: ['Tarefa', 'Vale usar?'],
      rows: [
        ['Encurtar um parágrafo confuso', 'Sim'],
        ['Achar o que a vaga pede e você não citou', 'Sim, conferindo'],
        ['Criar números de resultado', 'Não'],
        ['Traduzir para o inglês', 'Sim, com revisão de alguém'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Adaptar o currículo com os seus fatos',
    href: '/signup',
    note: 'O texto sai do que você confirmou. Se a vaga pede algo que você não tem, isso aparece como lacuna.',
    signedIn: true,
  },
  sections: [
    {
      id: 'fatos',
      title: 'Escreva os fatos antes de abrir a IA',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Dez minutos com papel e caneta resolvem mais que dez prompts. Para cada emprego, anote o que você fazia toda semana, com o quê, em que volume e o que mudou enquanto você estava lá.',
        },
        {
          kind: 'example',
          title: 'Fatos brutos de um estoquista',
          text: 'Atacado em Goiânia, 2022 a 2025.\nRecebia 4 caminhões por dia, conferia nota com coletor.\nEu e mais 5.\nInventário todo mês. Diferença caiu de 3% para 1% depois que passamos a contar por rua.\nEmpilhadeira: tenho curso.',
          why: 'Está feio e está ótimo. Tudo aí pode ser confirmado, e a IA só precisa arrumar.',
        },
        {
          kind: 'paragraph',
          text: 'Não lembra o número? Escreva “cerca de” ou deixe sem. Um número inventado cai na primeira pergunta do gestor.',
        },
      ],
    },
    {
      id: 'prompt',
      title: 'Um prompt que impede a invenção',
      symptom: 'O texto voltou com “liderança estratégica” e você era assistente.',
      blocks: [
        {
          kind: 'example',
          title: 'Prompt para copiar',
          text: 'Abaixo estão os fatos da minha experiência e o anúncio da vaga.\nReescreva a experiência em até 5 itens curtos, em português do Brasil.\nUse só os fatos que eu dei. Não acrescente número, ferramenta, cargo nem resultado.\nSe a vaga pede algo que não está nos fatos, liste em separado como “não informado”.\nSem adjetivos sobre mim.',
          why: 'A lista do que falta costuma ser a parte mais útil: ela lembra você de coisas que fez e esqueceu.',
        },
        {
          kind: 'paragraph',
          text: 'Peça uma versão por vaga e guarde o arquivo de fatos. Na próxima, você troca só o anúncio.',
        },
      ],
    },
    {
      id: 'cortar',
      title: 'O que apagar da resposta',
      blocks: [
        {
          kind: 'compare',
          weak: 'Profissional proativo e resiliente, com sólida experiência em gestão logística e foco em resultados.',
          strong:
            'Estoquista com 3 anos em atacado. Conferência com coletor, inventário mensal e curso de operador de empilhadeira.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Adjetivos que servem para qualquer pessoa.',
            'Ferramentas que você só viu de longe.',
            'Verbos maiores que o seu papel: “liderei” no lugar de “participei”.',
            'A palavra do anúncio repetida em todas as linhas.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Leia em voz alta. Se uma frase não sai da sua boca com naturalidade, reescreva do seu jeito.',
        },
        {
          kind: 'paragraph',
          text: 'O serviço público de carreiras do Reino Unido avisa que alguns sistemas de triagem tentam detectar currículo feito por IA e podem recusar. Ninguém de fora sabe quais empresas fazem isso. Um texto com fatos seus e frases suas funciona nos dois casos.',
          sourceIds: ['ncs'],
        },
      ],
    },
    {
      id: 'dados',
      title: 'O que não colar na conversa',
      symptom: 'Você ia colar o currículo inteiro, com CPF e endereço.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A ferramenta não precisa saber quem você é para melhorar um parágrafo. Tire nome, CPF, telefone, endereço e nome de clientes. Se a empresa anterior tem dados sigilosos, troque por uma descrição: “rede com 40 lojas”.',
        },
        {
          kind: 'paragraph',
          text: 'Pela LGPD, você pode perguntar a uma empresa que dados seus ela guarda e pedir a eliminação do que foi tratado com o seu consentimento, com as exceções previstas na lei. É mais fácil não enviar.',
          sourceIds: ['lgpd'],
        },
      ],
      action: {
        label: 'Guardar os seus fatos num só lugar',
        href: '/signup',
        note: 'Você preenche uma vez e usa em cada versão do currículo e da carta.',
        signedIn: true,
      },
    },
    {
      id: 'layout',
      title: 'Canva, colunas e ícones',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Modelo bonito com duas colunas e barrinhas de habilidade atrapalha a leitura automática e não diz nada ao recrutador: o que é “Excel, quatro bolinhas”? Prefira uma coluna, títulos comuns e PDF com texto que dá para selecionar.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Como organizar um currículo que o sistema lê',
              href: '/pt-br/blog/como-fazer-curriculo-ats',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'O recrutador percebe que usei IA?',
      answer:
        'Percebe quando o texto é genérico. Se cada linha tem um fato seu, a ferramenta usada importa pouco.',
    },
    {
      question: 'Preciso avisar que usei?',
      answer:
        'Só se perguntarem ou se o edital exigir. Aí responda a verdade: usei para organizar, os dados são meus.',
    },
    {
      question: 'A IA pode dar nota para o meu currículo?',
      answer:
        'Pode, mas a nota muda de uma tentativa para outra. Use a lista de lacunas e ignore a pontuação.',
    },
    {
      question: 'Serve para a carta de apresentação?',
      answer: 'Serve para encurtar. O motivo de querer aquela empresa tem que vir de você.',
    },
  ],
  sources: [
    {
      id: 'ncs',
      title: 'How to write a CV',
      publisher: 'National Careers Service, Reino Unido',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections',
      date: '2026-12-21',
    },
    {
      id: 'lgpd',
      title: 'Lei 13.709/2018 (LGPD), artigo 18: direitos do titular',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
      date: '2026-12-21',
    },
  ],
  related: ['como-fazer-curriculo-ats', 'carta-de-apresentacao', 'curriculo-em-ingles'],
  queries: [
    'curriculo com ia',
    'melhorar curriculo com ia',
    'chatgpt curriculo',
    'prompt chatgpt curriculo',
  ],
};
