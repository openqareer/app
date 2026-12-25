import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_FALE_SOBRE_VOCE: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'fale-sobre-voce',
  title: '“Fale sobre você”: como responder em dois minutos',
  description:
    'O que responder quando pedem “fale sobre você” na entrevista de emprego: estrutura de quatro partes, três exemplos por perfil e o que deixar de fora.',
  h1: '“Fale sobre você”: como responder em dois minutos',
  crumb: 'Fale sobre você',
  eyebrow: 'Entrevista',
  lead: '“Fale sobre você” é a primeira pergunta de quase toda entrevista e a que mais gente responde contando a infância. Quem pergunta quer saber por que você está ali.',
  short: {
    text: 'Diga o que você faz hoje, o que já resolveu de parecido com a vaga, por que quer mudar e termine com uma frase que devolva a palavra. Fique entre um minuto e meio e dois. Prepare os pontos sem decorar o texto. Família, signo e a lista completa de empregos ficam de fora.',
    table: {
      caption: 'As quatro partes',
      head: ['Parte', 'Tempo'],
      rows: [
        ['Quem você é no trabalho hoje', '20 segundos'],
        ['Um ou dois casos ligados à vaga', '60 segundos'],
        ['Por que esta vaga, por que agora', '20 segundos'],
        ['Frase para devolver a palavra', '5 segundos'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ensaiar a resposta em voz alta',
    href: '/signup',
    note: 'A simulação de entrevista com IA faz parte dos planos pagos e usa a vaga que você escolher.',
    signedIn: true,
  },
  sections: [
    {
      id: 'por-que',
      title: 'O que a pessoa quer ouvir',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ela tem o seu currículo aberto e talvez tenha lido por um minuto. A pergunta serve para quebrar o gelo e para ver se você sabe escolher o que importa. A sua resposta também decide a próxima pergunta, então termine perto de um assunto que você domina.',
        },
      ],
    },
    {
      id: 'exemplos',
      title: 'Três respostas, três perfis',
      symptom: 'Você não sabe por onde começar.',
      blocks: [
        {
          kind: 'example',
          title: 'Quem segue na mesma área',
          text: 'Sou técnica de enfermagem há nove anos, os últimos cinco em UTI adulto. Lá eu cuidava de dois leitos por plantão e treinava quem entrava. No ano passado ajudei a montar o checklist de troca de turno, e os erros de medicação registrados caíram. Vi que vocês estão abrindo uma UTI nova e quero participar da montagem. Posso contar como o checklist funcionava, se for útil.',
          why: 'Um caso com começo e fim, ligado ao que o hospital está fazendo agora.',
        },
        {
          kind: 'example',
          title: 'Quem está mudando',
          text: 'Trabalhei onze anos como vendedor de material de construção. O que eu fazia melhor era orçar obra e acompanhar entrega, e foi isso que me levou para o planejamento. Fiz o curso de MS Project no Senai e planejei a reforma de duas lojas da rede. Procuro uma vaga de assistente de planejamento em que eu use as duas coisas.',
          why: 'A mudança tem uma lógica e já existe uma prova pequena.',
        },
        {
          kind: 'example',
          title: 'Primeiro emprego',
          text: 'Terminei o ensino médio em dezembro e fiz o curso de assistente administrativo. No último ano cuidei do caixa da cantina da escola, uns R$ 400 por dia, e fechava a planilha com a professora. Gosto de conferir número e quero começar por contas a pagar.',
          why: 'Não pede desculpa pela falta de experiência: mostra uma responsabilidade real.',
        },
      ],
    },
    {
      id: 'fora',
      title: 'O que deixar de fora',
      symptom: 'Você fala cinco minutos e percebe que perdeu a pessoa.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Estado civil, filhos, religião e problemas de saúde.',
            'O histórico cargo por cargo, desde o primeiro estágio.',
            '“Sou perfeccionista” e outros rótulos sem caso.',
            'Reclamação do chefe atual, mesmo que seja verdade.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'A Lei 9.029 proíbe discriminar por sexo, idade, estado civil, situação familiar e outros motivos na hora de contratar. Você não precisa trazer esses assuntos, e pode responder com gentileza que prefere falar da experiência.',
          sourceIds: ['lei9029'],
        },
      ],
    },
    {
      id: 'treino',
      title: 'Como treinar sem decorar',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escreva quatro palavras, uma por parte.',
            'Fale olhando só para elas e grave no celular.',
            'Ouça e corte tudo o que não ajuda na vaga.',
            'Repita no dia seguinte, com outras frases.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Texto decorado quebra na primeira interrupção. Com quatro palavras na cabeça, você retoma de onde parou.',
        },
        {
          kind: 'paragraph',
          text: 'Na videochamada, deixe as quatro palavras num papel ao lado da câmera. Ler na tela aparece no olhar.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Pontos fortes e fracos: como responder',
              href: '/pt-br/blog/pontos-fortes-e-fracos',
            },
          ],
        },
      ],
      action: {
        label: 'Escolher os casos certos para a vaga',
        href: '/signup',
        note: 'O serviço mostra quais partes da sua experiência respondem ao que o anúncio pede.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'E se pedirem “fale sobre sua vida pessoal”?',
      answer:
        'Responda uma frase leve, como a cidade onde mora ou um esporte, e volte para o trabalho.',
    },
    {
      question: 'Posso começar perguntando o que querem saber?',
      answer:
        'Pode: “Prefere que eu comece pela experiência recente?”. Faça isso só se tiver a resposta pronta.',
    },
    {
      question: 'Devo falar da minha demissão aqui?',
      answer: 'Não é o lugar. Se perguntarem depois, explique em duas frases.',
    },
    {
      question: 'O recrutador e o gestor recebem a mesma resposta?',
      answer: 'A estrutura é a mesma. Para o gestor, escolha um caso mais técnico.',
    },
  ],
  sources: [
    {
      id: 'lei9029',
      title: 'Lei 9.029/1995: práticas discriminatórias na contratação',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l9029.htm',
      date: '2026-12-21',
    },
  ],
  related: ['perguntas-entrevista-de-emprego', 'pontos-fortes-e-fracos', 'entrevista-em-ingles'],
  queries: [
    'fale sobre você entrevista de emprego',
    'fale sobre você entrevista de emprego exemplo',
    'fale sobre você e sua trajetória profissional',
  ],
};
