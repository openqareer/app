import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: brasileiros em processos com entrevista em inglês. Fontes conferidas em 21/12/2026. */
export const PT_BR_ENTREVISTA_INGLES: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'entrevista-em-ingles',
  title: 'Entrevista em inglês: prepare respostas sem decorar',
  description:
    'Entrevista em inglês sem decorar texto: seis perguntas prováveis com respostas simples, frases para ganhar tempo e um plano de preparo para uma semana.',
  h1: 'Entrevista em inglês: prepare respostas sem decorar',
  crumb: 'Entrevista em inglês',
  eyebrow: 'Entrevista',
  lead: 'Na entrevista em inglês, ninguém espera sotaque perfeito. O que derruba é perder o fio quando a pergunta vem diferente da que você ensaiou.',
  short: {
    text: 'Descubra se a conversa toda será em inglês e com quem. Prepare cinco histórias de trabalho em frases curtas e anote só as palavras-chave. Aprenda quatro frases para pedir repetição e ganhar tempo. Treine falando, todos os dias, por uma semana. No dia, prefira uma frase simples e certa a uma longa e confusa.',
    table: {
      caption: 'Uma semana de preparo',
      head: ['Dia', 'Treino'],
      rows: [
        ['1 e 2', 'Escrever cinco histórias em tópicos'],
        ['3 e 4', 'Contar cada uma gravando no celular'],
        ['5', 'Perguntas sobre salário, fuso e contrato'],
        ['6', 'Conversa de 30 minutos com alguém'],
        ['7', 'Testar câmera, som e descansar'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Treinar perguntas da vaga',
    href: '/signup',
    note: 'A prática de entrevista com IA é um recurso dos planos pagos. Ela mostra onde a resposta ficou vaga.',
    signedIn: true,
  },
  sections: [
    {
      id: 'perguntas',
      title: 'Seis perguntas e respostas curtas',
      blocks: [
        {
          kind: 'table',
          caption: 'Perguntas prováveis',
          head: ['Pergunta', 'Um começo de resposta'],
          rows: [
            ['Tell me about yourself', 'I’m a backend developer with six years in payments'],
            ['Why are you leaving?', 'My team was cut and I want to stay in fintech'],
            ['Tell me about a conflict', 'A client wanted a date we could not meet'],
            [
              'What is your biggest weakness?',
              'I used to take on too much. Now I list priorities with my manager',
            ],
            [
              'What are your salary expectations?',
              'Between 3,500 and 4,200 dollars a month, as a contractor',
            ],
            ['Do you have any questions?', 'How does the team split work across time zones?'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Repare no tamanho das frases. Sujeito, verbo, fato. Você pode juntar duas com “so” ou “but” e já soa natural.',
        },
      ],
    },
    {
      id: 'historias',
      title: 'Conte uma história, não um texto',
      symptom: 'Você decorou tudo e travou na primeira interrupção.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Uma boa base é a sequência conhecida em inglês como STAR: situação, tarefa, ação e resultado. Anote uma palavra para cada parte e fale a partir delas.',
          sourceIds: ['star'],
        },
        {
          kind: 'example',
          title: 'A mesma história em tópicos e falada',
          text: 'Tópicos: Black Friday / site slow / found one query / 9 s to 2 s\n\nFalada: Last Black Friday our site got slow. I was on call. I found one database query that blocked everything and rewrote it. The page went from nine seconds to two, and we did not lose the evening sales.',
          why: 'Só passado simples. O resultado aparece em número, que é fácil de entender em qualquer sotaque.',
        },
      ],
    },
    {
      id: 'ganhar-tempo',
      title: 'Frases para quando você não entendeu',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Sorry, could you say that again more slowly?',
            'Do you mean my last job or in general?',
            'Let me think for a second.',
            'I don’t know the word in English. It is the document we sign when goods arrive.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'A última é a mais útil. Explicar a palavra que falta mostra que você consegue trabalhar em inglês. Parar em silêncio não mostra.',
        },
        {
          kind: 'paragraph',
          text: 'Evite responder “yes” para algo que não entendeu. Pode ser uma pergunta sobre disponibilidade à noite.',
        },
      ],
      action: {
        label: 'Rever sua experiência antes da conversa',
        href: '/signup',
        note: 'Os fatos do currículo ajudam a escolher as cinco histórias.',
        signedIn: true,
      },
    },
    {
      id: 'logistica',
      title: 'Fuso, contrato e conexão',
      symptom: 'A entrevista estava marcada para “3 PM ET”.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Confirme o horário já convertido: “That is 5 PM in São Paulo, right?”. Os Estados Unidos têm horário de verão e o Brasil não tem hoje, então a diferença muda ao longo do ano.',
        },
        {
          kind: 'paragraph',
          text: 'Pergunte se a contratação é como empregado ou contractor, em que moeda pagam e quantas horas em comum o time exige. Deixe isso para o fim, a não ser que o recrutador abra o assunto.',
        },
        {
          kind: 'paragraph',
          text: 'Tenha o celular com internet móvel ao lado. Se a conexão cair, mande uma linha: “My internet dropped, joining again in one minute”.',
        },
      ],
    },
    {
      id: 'depois',
      title: 'No mesmo dia',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Mande um agradecimento de três linhas e cite algo que vocês conversaram. Anote as perguntas que ouviu. A próxima entrevista em inglês vai repetir metade delas.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Preparar o currículo em inglês', href: '/pt-br/blog/curriculo-em-ingles' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Meu inglês é intermediário. Vou à entrevista?',
      answer:
        'Vá, se a vaga não exige fluência no dia a dia. Avise o recrutador do seu nível antes, para ninguém ser pego de surpresa.',
    },
    {
      question: 'Posso usar anotações?',
      answer: 'Tópicos, sim. Ler um texto pronto aparece no ritmo da voz e no olhar.',
    },
    {
      question: 'E se eu errar a gramática?',
      answer: 'Continue. Corrija só se o erro mudou o sentido, como trocar “fifteen” por “fifty”.',
    },
    {
      question: 'Posso pedir para responder em português?',
      answer:
        'Se a pessoa fala português, pergunte. Para vaga que usa inglês todo dia, faça ao menos uma parte em inglês.',
    },
  ],
  sources: [
    {
      id: 'star',
      title: 'The STAR method',
      publisher: 'National Careers Service, Reino Unido',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/interview-advice/the-star-method',
      date: '2026-12-21',
    },
  ],
  related: ['curriculo-em-ingles', 'vagas-em-dolar-para-brasileiros', 'fale-sobre-voce'],
  queries: [
    'entrevista em inglês',
    'entrevista em inglês perguntas e respostas',
    'entrevista em inglês para iniciantes',
    'pontos fortes e fracos entrevista em ingles',
  ],
};
