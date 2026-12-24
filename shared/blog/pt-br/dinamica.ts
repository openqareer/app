import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_DINAMICA: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'dinamica-de-grupo',
  title: 'Dinâmica de grupo no processo seletivo: como participar',
  description:
    'Dinâmica de grupo no processo seletivo de estágio, trainee e loja: o que observam, os formatos mais comuns, como agir se você é tímido e o que evitar.',
  h1: 'Dinâmica de grupo no processo seletivo: como participar',
  crumb: 'Dinâmica de grupo',
  eyebrow: 'Processo seletivo',
  lead: 'Doze pessoas, uma cartolina e vinte minutos. Na dinâmica de grupo, quem observa olha menos para a cartolina e mais para o que você faz quando alguém discorda.',
  short: {
    text: 'A dinâmica serve para ver você em grupo: se escuta, se ajuda o time a terminar no prazo e se defende uma ideia sem atropelar. Fale cedo, uma vez, mesmo que seja para organizar o tempo. Chame quem está quieto. Aceite uma ideia melhor que a sua. Falar mais que todos não dá ponto.',
    table: {
      caption: 'O que se observa',
      head: ['Sinal', 'Como aparece'],
      rows: [
        ['Escuta', 'Retoma o que o outro disse'],
        ['Organização', 'Propõe divisão de tempo'],
        ['Argumento', 'Dá um motivo, não repete a opinião'],
        ['Reação à discordância', 'Continua calmo e busca saída'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Conhecer a empresa antes da dinâmica',
    href: '/signup',
    note: 'Abra a vaga e veja quais requisitos o anúncio repete. É provável que sejam eles os observados.',
    signedIn: true,
  },
  sections: [
    {
      id: 'formatos',
      title: 'Os formatos mais comuns',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Apresentação em um minuto, às vezes em dupla: você apresenta o colega.',
            'Caso para resolver em grupo, com pouco tempo e informação faltando.',
            'Construção com papel, blocos ou barbante.',
            'Debate com lados definidos por sorteio.',
            'Simulação de atendimento a um cliente irritado.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Em processos a distância, o grupo vai para uma sala de vídeo com um documento compartilhado. Ofereça-se para escrever: você fica visível e ajuda de verdade.',
        },
      ],
    },
    {
      id: 'tempo',
      title: 'Os primeiros três minutos',
      symptom: 'O grupo começa a falar ao mesmo tempo.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Muitos grupos fracassam porque ninguém leu a tarefa até o fim. Ler em voz alta e sugerir uma divisão já é uma contribuição.',
        },
        {
          kind: 'example',
          title: 'Uma fala que organiza',
          text: 'Gente, temos vinte minutos. Que tal cinco para ideias, dez para montar e cinco para ensaiar? A Bia anota? O enunciado pede três ações e o custo, então precisamos chegar nos dois.',
          why: 'Dá um rumo sem virar chefe, e lembra o que a tarefa pede.',
        },
      ],
    },
    {
      id: 'timido',
      title: 'Se você é mais quieto',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Quieto não é problema. Invisível é. Combine com você mesmo duas falas: uma no começo, uma no fim.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Faça uma pergunta que ninguém fez: “Esse orçamento inclui entrega?”.',
            'Junte duas ideias: “A do Caio resolve o prazo e a da Lu, o custo”.',
            'Cuide do relógio e avise quando faltar pouco.',
            'Apresente uma parte curta no final.',
          ],
        },
      ],
      action: {
        label: 'Treinar a apresentação de um minuto',
        href: '/signup',
        note: 'Nos planos pagos, a simulação com IA ajuda a cortar o que sobra antes do dia.',
        signedIn: true,
      },
    },
    {
      id: 'evitar',
      title: 'O que elimina',
      symptom: 'Um candidato interrompeu todo mundo e saiu achando que foi bem.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Interromper ou refazer sozinho a parte do outro.',
            'Rir da ideia de alguém.',
            'Concordar com tudo e não propor nada.',
            'Olhar para o avaliador enquanto fala com o grupo.',
            'Mexer no celular na espera. A observação costuma começar na recepção.',
          ],
        },
      ],
    },
    {
      id: 'limites',
      title: 'O que você pode recusar',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Contato físico, exposição de assunto íntimo, religião, política ou brincadeira humilhante não medem competência. Diga com calma: “Prefiro não falar disso, posso contar um caso de trabalho?”.',
        },
        {
          kind: 'paragraph',
          text: 'A lei proíbe critérios como sexo, idade, raça, estado civil e deficiência no acesso ao emprego. Isso vale também na dinâmica.',
          sourceIds: ['lei9029'],
        },
        {
          kind: 'paragraph',
          text: 'Se você precisa de adaptação, como intérprete de Libras ou sala acessível, avise ao confirmar presença.',
        },
      ],
    },
    {
      id: 'depois',
      title: 'Depois que acaba',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Anote o tema, o seu papel e o que diria diferente. Na entrevista seguinte é comum ouvir: “Como você acha que foi na dinâmica?”. Responda com uma coisa boa e uma que mudaria, sem falar mal de ninguém.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'O teste que costuma vir antes',
              href: '/pt-br/blog/teste-de-perfil-comportamental',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Quem lidera o grupo passa?',
      answer: 'Nem sempre. Se a vaga é de análise, um bom observador pode interessar mais.',
    },
    {
      question: 'E se meu grupo não terminar?',
      answer:
        'Mostrem o que ficou pronto e expliquem o que fariam com mais tempo. A atitude nessa hora conta.',
    },
    {
      question: 'Que roupa usar?',
      answer: 'A que você usaria no primeiro dia naquela empresa, confortável para se mexer.',
    },
    {
      question: 'Quanto tempo dura?',
      answer:
        'De uma a três horas, em geral. Pergunte no convite para organizar transporte e trabalho.',
    },
  ],
  sources: [
    {
      id: 'lei9029',
      title: 'Lei 9.029/1995: acesso ao emprego sem discriminação',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l9029.htm',
      date: '2026-12-21',
    },
  ],
  related: [
    'teste-de-perfil-comportamental',
    'curriculo-primeiro-emprego',
    'perguntas-entrevista-de-emprego',
  ],
  queries: [
    'dinâmica de grupo processo seletivo',
    'dinamica de grupo entrevista',
    'dinamica de grupo para processo seletivo',
  ],
};
