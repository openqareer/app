import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_GUPY: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'gupy-como-funciona',
  title: 'Gupy: como funciona a candidatura e o que você controla',
  description:
    'Como funciona a candidatura na Gupy: o que a inteligência artificial lê, o que pode reprovar na hora, para que servem os testes e onde ajustar o seu perfil.',
  h1: 'Gupy: como funciona a candidatura',
  crumb: 'Gupy',
  eyebrow: 'Plataformas',
  lead: 'A Gupy é o sistema, a empresa é quem contrata. Separar as duas coisas ajuda a entender por que uma resposta demora e o que dá para mudar do seu lado.',
  short: {
    text: 'Você preenche o perfil, responde às perguntas da vaga e entra numa lista ordenada por afinidade com os requisitos. Segundo a Gupy, a leitura automática usa os campos Habilidades e Experiência. Quem decide é a empresa. Capriche nesses dois campos, responda com cuidado às perguntas obrigatórias e faça os testes dentro do prazo.',
    table: {
      caption: 'O que depende de você e o que não depende',
      head: ['Parte do processo', 'Quem controla'],
      rows: [
        ['Campos Habilidades e Experiência', 'Você'],
        ['Respostas às perguntas obrigatórias', 'Você'],
        ['Requisitos e critérios que eliminam', 'A empresa da vaga'],
        ['Prazo para dar retorno', 'A empresa da vaga'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Conferir se a vaga combina com você',
    href: '/signup',
    note: 'Compare a sua experiência com os requisitos antes de gastar uma hora num formulário.',
    signedIn: true,
  },
  sections: [
    {
      id: 'ordem',
      title: 'O que acontece depois do clique',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A Gupy explica que a ferramenta lê os campos Habilidades e Experiência, compara com os requisitos cadastrados pela empresa e coloca as candidaturas em ordem. A decisão final fica com as pessoas do recrutamento.',
          sourceIds: ['passar'],
        },
        {
          kind: 'paragraph',
          text: 'Nome, endereço e idade não entram nessa leitura, e os dados de diversidade também não, diz a empresa. Isso vale para a ordenação automática. O recrutador que abre o seu perfil vê o que você escreveu nele.',
          sourceIds: ['avalia'],
        },
        {
          kind: 'paragraph',
          text: 'Não existe nota de corte pública. Se alguém promete “99% de aderência” com um truque de palavras, está vendendo palpite.',
        },
      ],
    },
    {
      id: 'elimina',
      title: 'O que pode reprovar na hora',
      symptom: 'A recusa chegou minutos depois da inscrição.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Uma empresa pode marcar critérios eliminatórios no cadastro, conferidos nos dados que você preenche na etapa “Dados adicionais”. Quem não cumpre recebe a reprovação automática.',
          sourceIds: ['passar'],
        },
        {
          kind: 'paragraph',
          text: 'Costuma ser algo objetivo: morar na cidade, ter CNH, aceitar o turno, ter o registro profissional. Leia cada pergunta duas vezes. Um “não” marcado por pressa em “tem disponibilidade para viajar?” encerra a candidatura antes de alguém ler o resto.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Se o requisito é real e você não atende, guarde a energia para outra vaga.',
            'Se você atende em parte, não marque “sim” sem poder explicar na entrevista.',
            'Se a pergunta é ambígua, escreva a explicação no campo aberto, quando houver.',
          ],
        },
      ],
    },
    {
      id: 'perfil',
      title: 'Arrume os dois campos que são lidos',
      symptom: 'Você anexou um PDF caprichado e deixou o perfil pela metade.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O PDF bonito não compensa um campo Experiência com três palavras. Copie do seu currículo as atividades e os resultados, cargo por cargo, com as ferramentas pelo nome.',
        },
        {
          kind: 'compare',
          weak: 'Auxiliar administrativo. Rotinas gerais do setor.',
          strong:
            'Auxiliar administrativo, 2021 a 2025. Lançamento de 300 notas por mês no TOTVS Protheus, conciliação bancária e atendimento a 40 fornecedores.',
        },
        {
          kind: 'paragraph',
          text: 'Em Habilidades, use o nome que a vaga usa quando ele é verdadeiro para você. “Excel” e “pacote Office” são coisas diferentes para quem procura alguém que faça tabela dinâmica.',
        },
        {
          kind: 'paragraph',
          text: 'Mudou de emprego ou fez um curso? Atualize o perfil antes da próxima candidatura e confira se a vaga em que você já está inscrito mostra a versão nova.',
        },
      ],
      action: {
        label: 'Reescrever a experiência para esta vaga',
        href: '/signup',
        note: 'O serviço usa os fatos que você confirmou e mostra o que a vaga pede e ainda não aparece no currículo.',
        signedIn: true,
      },
    },
    {
      id: 'testes',
      title: 'Testes, vídeo e perguntas extras',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Depois da ordenação podem vir testes técnicos ou de comportamento, entrevistas gravadas ou ao vivo e, por fim, a decisão. A quantidade de etapas muda de empresa para empresa.',
          sourceIds: ['etapas'],
        },
        {
          kind: 'paragraph',
          text: 'Faça teste técnico descansado e com internet estável, porque muitos não deixam recomeçar. No teste de comportamento, responda pensando em como você trabalha de verdade. Tentar adivinhar o perfil desejado costuma gerar respostas que se contradizem.',
        },
        {
          kind: 'checklist',
          title: 'Antes de clicar em enviar',
          items: [
            'A cidade e a disponibilidade estão certas.',
            'As datas do perfil batem com as do PDF.',
            'As habilidades citadas aparecem em algum cargo.',
            'O e-mail cadastrado é um que você abre todo dia.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Como entender o status da candidatura',
              href: '/pt-br/blog/processo-seletivo-em-andamento',
            },
            {
              label: 'O que esperar do teste comportamental',
              href: '/pt-br/blog/teste-de-perfil-comportamental',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'A Gupy cobra do candidato?',
      answer:
        'Não. A empresa afirma que não cobra cadastro nem participação em processo seletivo. Se alguém pedir dinheiro em nome dela, é golpe.',
    },
    {
      question: 'Posso me candidatar a várias vagas da mesma empresa?',
      answer:
        'Pode, se elas fazem sentido para a sua experiência. Dez inscrições em áreas sem relação entre si passam a impressão de que você não leu nenhuma.',
    },
    {
      question: 'Vale repetir palavras da vaga?',
      answer:
        'Vale usar o mesmo termo para algo que você fez. Colar a lista inteira de requisitos cria perguntas que você não vai conseguir responder na entrevista.',
    },
    {
      question: 'Fui reprovado. Posso tentar de novo?',
      answer:
        'Em outra vaga, sim. Na mesma, depende da empresa. Aproveite para rever as respostas eliminatórias e o campo Experiência.',
    },
  ],
  sources: [
    {
      id: 'passar',
      title: 'Como passar pelos agentes de IA da Gupy: guia completo',
      publisher: 'Gupy',
      url: 'https://www.gupy.io/blog-do-emprego/como-passar-pela-ia-da-gupy',
      date: '2026-12-21',
    },
    {
      id: 'avalia',
      title: 'O que a Inteligência Artificial da Gupy avalia e não avalia?',
      publisher: 'Gupy',
      url: 'https://www.gupy.io/blog-do-emprego/o-que-a-gaia-avalia',
      date: '2026-12-21',
    },
    {
      id: 'etapas',
      title: 'Etapas do recrutamento: como funcionam e como acompanhar seu avanço',
      publisher: 'Gupy',
      url: 'https://www.gupy.io/blog-do-emprego/etapas-do-recrutamento',
      date: '2026-12-21',
    },
  ],
  related: [
    'processo-seletivo-em-andamento',
    'teste-de-perfil-comportamental',
    'como-fazer-curriculo-ats',
  ],
  queries: [
    'gupy como funciona',
    'gupy curriculo',
    'gupy teste',
    'processo seletivo gupy como funciona',
  ],
};
