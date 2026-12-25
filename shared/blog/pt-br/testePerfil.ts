import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_TESTE_PERFIL: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'teste-de-perfil-comportamental',
  title: 'Teste de perfil comportamental: o que é e como encarar',
  description:
    'Teste de perfil comportamental na seleção: o que o DISC e parecidos medem, a diferença para teste psicológico, como responder e o que pedir depois.',
  h1: 'Teste de perfil comportamental: o que é e como encarar',
  crumb: 'Teste de perfil',
  eyebrow: 'Processo seletivo',
  lead: 'O teste de perfil comportamental chega num link com quarenta adjetivos para marcar. Não existe gabarito, mas existe um jeito ruim de responder: tentar adivinhar.',
  short: {
    text: 'O teste descreve como você diz que age, em tendências como ritmo, contato com pessoas e apego a regras. Responda pensando em situações reais do trabalho, sem buscar o perfil ideal. Faça em um lugar calmo, dentro do prazo. Depois, pergunte como o resultado é usado. Teste psicológico é outra coisa e só um psicólogo pode aplicar.',
    table: {
      caption: 'Três testes que se confundem',
      head: ['Tipo', 'O que mostra'],
      rows: [
        ['Perfil comportamental', 'Preferências que você declara'],
        ['Teste psicológico', 'Características medidas por psicólogo'],
        ['Raciocínio lógico ou técnico', 'Acertos e erros'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver o que a vaga pede além do teste',
    href: '/signup',
    note: 'Requisitos e lacunas aparecem lado a lado, para você se preparar para as outras etapas.',
    signedIn: true,
  },
  sections: [
    {
      id: 'disc',
      title: 'O que o DISC e parecidos dizem',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O DISC agrupa respostas em quatro tendências: dominância, influência, estabilidade e conformidade. Outros questionários usam cores, animais ou letras, com a mesma ideia. O resultado é um retrato do que você marcou naquele dia.',
        },
        {
          kind: 'paragraph',
          text: 'Ele não mede inteligência nem competência. Uma pessoa com “estabilidade” alta pode ser ótima vendedora, e a empresa que descarta gente só pela letra está usando mal a ferramenta.',
        },
      ],
    },
    {
      id: 'psicologico',
      title: 'Quando é teste psicológico',
      symptom: 'Pediram para desenhar uma casa e uma árvore.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O uso profissional de testes psicológicos é privativo de psicólogos, diz a lei que regula a profissão. O Conselho Federal de Psicologia mantém um sistema que avalia quais instrumentos têm qualidade técnica.',
          sourceIds: ['cfp'],
        },
        {
          kind: 'paragraph',
          text: 'Se aplicarem algo assim, pergunte o nome do profissional e o número do CRP. A pergunta é normal e um psicólogo responde sem se ofender. Peça também a conversa de devolutiva, em que ele explica o resultado para você.',
        },
      ],
    },
    {
      id: 'responder',
      title: 'Como responder',
      symptom: 'Você quer parecer líder e marca tudo o que é “forte”.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Pense no seu último ano de trabalho, sem misturar com a vida em casa.',
            'Vá pela primeira resposta, sem reler dez vezes.',
            'Aceite os opostos: quem é rápido raramente é também o mais detalhista.',
            'Faça de uma vez, sem abrir outras abas.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Muitos questionários repetem a mesma ideia com outras palavras. Quem monta um personagem se contradiz, e o relatório acusa incoerência.',
        },
        {
          kind: 'paragraph',
          text: 'Existe um motivo menos óbvio para ser sincero: se a vaga pede 60 ligações por dia e isso esgota você, passar no teste é o pior resultado.',
        },
      ],
    },
    {
      id: 'uso',
      title: 'O que a empresa faz com o resultado',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Na Gupy, o teste de perfil é uma análise complementar que a empresa pode acrescentar, e a leitura automática do currículo não usa esse dado. Outras plataformas funcionam de outro jeito.',
          sourceIds: ['gupy'],
        },
        {
          kind: 'paragraph',
          text: 'Quando a decisão é só automática e afeta você, a LGPD permite pedir revisão e informações sobre os critérios. Use o canal de privacidade da empresa.',
          sourceIds: ['lgpd'],
        },
      ],
      action: {
        label: 'Contar em fatos como você trabalha',
        href: '/signup',
        note: 'Um caso real na entrevista pesa mais que qualquer gráfico. Reúna os seus antes da próxima etapa.',
        signedIn: true,
      },
    },
    {
      id: 'entrevista',
      title: 'Se o resultado virar pergunta',
      blocks: [
        {
          kind: 'paragraph',
          text: '“Seu perfil deu pouca atenção a regras. É assim mesmo?” Não brigue com o relatório. Conte um caso: “No laboratório eu seguia o protocolo à risca, porque o erro ia para o paciente. Em ideia nova, eu proponho antes de pedir licença”.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Falar de pontos fortes e fracos',
              href: '/pt-br/blog/pontos-fortes-e-fracos',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Dá para reprovar?',
      answer:
        'Não há nota. A empresa pode achar que o perfil não combina com a função e parar por ali.',
    },
    {
      question: 'Posso refazer?',
      answer: 'Em geral não na mesma vaga. Se a internet caiu, escreva ao suporte no mesmo dia.',
    },
    {
      question: 'Treinar com testes grátis ajuda?',
      answer:
        'Ajuda a conhecer o formato. O resultado de um site aleatório não diz nada sobre a vaga.',
    },
    {
      question: 'O resultado muda com o tempo?',
      answer: 'Muda, porque você responde pensando na fase atual.',
    },
  ],
  sources: [
    {
      id: 'cfp',
      title: 'Nova resolução do CFP destaca diretrizes para a avaliação psicológica',
      publisher: 'Conselho Federal de Psicologia',
      url: 'https://site.cfp.org.br/nova-resolucao-do-cfp-destaca-diretrizes-para-a-avaliacao-psicologica/',
      date: '2026-12-21',
    },
    {
      id: 'gupy',
      title: 'O que a Inteligência Artificial da Gupy avalia e não avalia?',
      publisher: 'Gupy',
      url: 'https://www.gupy.io/blog-do-emprego/o-que-a-gaia-avalia',
      date: '2026-12-21',
    },
    {
      id: 'lgpd',
      title: 'LGPD, artigo 20: revisão de decisões automatizadas',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
      date: '2026-12-21',
    },
  ],
  related: ['gupy-como-funciona', 'pontos-fortes-e-fracos', 'dinamica-de-grupo'],
  queries: [
    'teste de perfil comportamental',
    'teste de perfil comportamental disc',
    'gupy teste de perfil',
    'gupy teste fit cultural',
  ],
};
