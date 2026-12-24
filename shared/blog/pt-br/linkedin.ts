import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_LINKEDIN: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'linkedin-para-conseguir-emprego',
  title: 'LinkedIn para conseguir emprego: perfil, vagas e contato',
  description:
    'Como usar o LinkedIn para conseguir emprego: título e resumo do perfil, busca de vagas com filtro, aviso só para recrutadores e mensagens que têm resposta.',
  h1: 'LinkedIn para conseguir emprego',
  crumb: 'LinkedIn',
  eyebrow: 'Plataformas',
  lead: 'Para conseguir emprego pelo LinkedIn, você não precisa virar criador de conteúdo. Um perfil claro, uma busca salva e cinco mensagens por semana já movimentam a busca.',
  short: {
    text: 'Ponha no título o cargo que você procura e a sua especialidade. Escreva resultados na experiência. Salve uma busca de vagas e abra as novas no mesmo dia. Depois de se candidatar, escreva para alguém da área com uma pergunta curta. Se está empregado, avise só os recrutadores.',
    table: {
      caption: 'Vinte minutos por dia',
      head: ['Dia', 'O que fazer'],
      rows: [
        ['Segunda', 'Rever vagas novas e escolher três'],
        ['Terça e quarta', 'Candidatar-se com o currículo ajustado'],
        ['Quinta', 'Escrever para duas pessoas da área'],
        ['Sexta', 'Responder mensagens e anotar retornos'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Preparar o currículo antes de se candidatar',
    href: '/signup',
    note: 'Pelo LinkedIn ou pelo site da empresa, a versão enviada precisa falar daquela vaga.',
    signedIn: true,
  },
  sections: [
    {
      id: 'titulo',
      title: 'O título é a parte que todo mundo lê',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ele aparece na busca, nos comentários e no convite. “Em busca de recolocação” ocupa o espaço em que caberia a sua profissão.',
        },
        {
          kind: 'compare',
          weak: 'Em busca de novas oportunidades / Open to Work',
          strong: 'Analista de folha de pagamento / eSocial, admissão e férias / Curitiba',
        },
        {
          kind: 'paragraph',
          text: 'Na experiência, três linhas por cargo bastam: o que era a empresa, o que você fazia e um resultado. Coloque as ferramentas pelo nome, porque é por elas que o recrutador pesquisa.',
        },
      ],
    },
    {
      id: 'aviso',
      title: 'Avisar que procura sem o chefe saber',
      symptom: 'Você está empregado e tem medo do selo verde.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Dá para escolher quem vê: todos ou só quem usa a ferramenta de recrutamento do LinkedIn. A própria ajuda do site avisa que tenta esconder o aviso dos recrutadores da sua empresa atual, mas não garante privacidade completa.',
          sourceIds: ['otw'],
        },
        {
          kind: 'paragraph',
          text: 'Um recrutador terceirizado que atende a sua empresa pode ver. Se isso traria problema, deixe o aviso desligado e use só a busca e o contato direto.',
        },
      ],
    },
    {
      id: 'busca',
      title: 'Uma busca de vagas sem excesso de resultados',
      symptom: 'Aparecem 800 resultados e metade não serve.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escreva o cargo entre aspas e teste dois ou três nomes diferentes.',
            'Filtre por data: última semana.',
            'Filtre por local e modelo de trabalho.',
            'Salve a busca com aviso diário.',
            'Abra a vaga no site da empresa antes de se candidatar.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'O último passo evita anúncio velho e golpe. Se a vaga não está na página de carreiras, pergunte a alguém da empresa.',
        },
        {
          kind: 'paragraph',
          text: 'Ignore o número de candidatos. Ele pode incluir gente que clicou e não terminou, e não diz quantas pessoas cumprem os requisitos.',
        },
      ],
      action: {
        label: 'Reunir vagas de várias fontes',
        href: '/signup',
        note: 'As repetidas somem da lista e cada uma leva à página original.',
        signedIn: true,
      },
    },
    {
      id: 'mensagem',
      title: 'A mensagem que alguém responde',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Escreva para quem faz o trabalho ou para quem lidera o time. O recrutador recebe dezenas por dia.',
        },
        {
          kind: 'example',
          title: 'Depois da candidatura',
          text: 'Oi, Renata. Me candidatei à vaga de analista de folha aí na empresa. Cuidei da folha de 600 pessoas e da entrada no eSocial na firma anterior. O time ainda faz o fechamento internamente ou terceirizou? Obrigado, Paulo.',
          why: 'Diz a vaga, dá um motivo para olhar o perfil e faz uma pergunta que se responde em uma linha.',
        },
        {
          kind: 'paragraph',
          text: 'Não peça emprego na primeira mensagem nem mande o currículo sem alguém pedir. Se não houver resposta em uma semana, siga em frente.',
        },
      ],
    },
    {
      id: 'publicar',
      title: 'Precisa publicar?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Não. Ajuda comentar com algo útil em posts da sua área, uma ou duas vezes por semana. Se quiser escrever, conte um problema de trabalho que você resolveu, sem nome de cliente.',
        },
        {
          kind: 'paragraph',
          text: 'Relato de desemprego com pedido de curtida traz apoio e pouca vaga. Se fizer, diga o cargo, a cidade e o que você sabe fazer, para que quem quiser indicar você consiga.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Vale a pena pagar o Premium?',
      answer:
        'Só se você vai usar as mensagens para quem não conhece. O básico de perfil, busca e candidatura é gratuito.',
    },
    {
      question: 'Foto é obrigatória?',
      answer: 'Não, mas perfil sem foto parece abandonado. Rosto visível e fundo simples resolvem.',
    },
    {
      question: 'Preciso de perfil em inglês?',
      answer:
        'Se você quer vaga fora ou em multinacional, crie a segunda versão do perfil nas configurações de idioma.',
    },
    {
      question: 'É estranho adicionar desconhecidos?',
      answer: 'É comum. Diga em uma frase por que está adicionando a pessoa.',
    },
  ],
  sources: [
    {
      id: 'otw',
      title: 'Informar aos recrutadores que você está aberto a novas oportunidades',
      publisher: 'Ajuda do LinkedIn',
      url: 'https://www.linkedin.com/help/linkedin/answer/a507508?lang=pt',
      date: '2026-12-21',
    },
  ],
  related: ['golpe-vaga-de-emprego', 'gupy-como-funciona', 'curriculo-com-ia'],
  queries: [
    'como usar o linkedin para conseguir emprego',
    'linkedin vagas de emprego',
    'linkedin perfil profissional',
  ],
};
