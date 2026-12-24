import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_NAO_CONSIGO_EMPREGO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'nao-consigo-emprego',
  title: 'Não consigo emprego: descubra em que etapa a busca trava',
  description:
    'Não consegue emprego? Conte candidaturas, respostas e entrevistas do último mês, descubra em que etapa a busca trava e mude uma coisa de cada vez.',
  h1: 'Não consigo emprego: em que etapa a busca trava',
  crumb: 'Não consigo emprego',
  eyebrow: 'Diagnóstico',
  lead: 'Por trás de “não consigo emprego” há problemas diferentes: “ninguém me chama” e “fui a seis entrevistas e nada” pedem consertos diferentes. Antes de refazer tudo, conte.',
  short: {
    text: 'Anote as candidaturas das últimas quatro semanas e quantas viraram resposta, entrevista e proposta. Se quase ninguém responde, o problema está nas vagas escolhidas ou no currículo. Se há entrevista e nenhuma proposta, está na conversa ou na pretensão. Mude um ponto por vez, por duas semanas, e conte de novo.',
    table: {
      caption: 'Onde olhar primeiro',
      head: ['O que acontece', 'Onde mexer'],
      rows: [
        ['Muitas inscrições, quase nenhuma resposta', 'Escolha das vagas e topo do currículo'],
        ['Resposta do RH e silêncio depois', 'Pretensão, cidade, regime'],
        ['Entrevistas e nenhuma proposta', 'Exemplos e respostas'],
        ['Chega à final e perde', 'Referências, detalhe técnico, concorrência'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver em quais vagas você entra forte',
    href: '/signup',
    note: 'A lista mostra o quanto cada vaga combina com o seu currículo e quais requisitos faltam.',
    signedIn: true,
  },
  sections: [
    {
      id: 'conta',
      title: 'Faça a conta do último mês',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Abra o e-mail e o histórico das plataformas. Quatro números bastam: candidaturas enviadas, respostas de pessoas, entrevistas e propostas. Resposta automática de “recebemos seu currículo” não conta.',
        },
        {
          kind: 'example',
          title: 'A conta da Débora, analista fiscal em Contagem',
          text: 'Candidaturas: 46.\nRespostas de uma pessoa: 3.\nEntrevistas: 2.\nPropostas: 0.\nDas 46 vagas, 29 pediam inglês fluente ou CRC, e eu não tenho nenhum dos dois.',
          why: 'Quase dois terços das candidaturas estavam perdidas na escolha. Refazer o currículo não resolveria isso.',
        },
        {
          kind: 'paragraph',
          text: 'O desemprego no país estava em 5,2% no terceiro trimestre de 2026, segundo o IBGE. O número serve para lembrar que há contratação acontecendo. Ele não diz nada sobre a sua área nem sobre a sua cidade.',
          sourceIds: ['ibge'],
        },
      ],
    },
    {
      id: 'vagas',
      title: 'Poucas respostas: olhe as vagas antes do currículo',
      symptom: 'Você se inscreve em tudo o que aparece.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pegue as últimas vinte vagas e marque os requisitos obrigatórios que você cumpre. Se na maioria falta mais de um, a lista está errada. Procure o mesmo trabalho com outro nome: “analista de suprimentos” e “comprador” podem ser a mesma cadeira.',
        },
        {
          kind: 'paragraph',
          text: 'Olhe também a data. Uma vaga aberta há dois meses pode já estar na fase final. Inscrição na primeira semana tem mais chance de ser lida.',
        },
        {
          kind: 'paragraph',
          text: 'Requisito desejável não é obrigatório. E a CLT não deixa a empresa exigir mais de seis meses de experiência comprovada no mesmo tipo de atividade para contratar. Na prática, muita vaga pede anos. Use a regra para não se eliminar sozinho, sem esperar que ela abra a porta.',
          sourceIds: ['clt'],
        },
      ],
    },
    {
      id: 'topo',
      title: 'O currículo que ninguém entende em dez segundos',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Mostre o primeiro terço da página a alguém de fora e pergunte: que cargo eu quero e o que eu já fiz? Se a pessoa hesitar, comece por aí.',
        },
        {
          kind: 'compare',
          weak: 'Profissional dinâmico em busca de novos desafios.',
          strong:
            'Analista fiscal com 6 anos em indústria. Apuração de ICMS e PIS/Cofins, SPED e fechamento mensal em SAP.',
        },
      ],
      action: {
        label: 'Ajustar o topo do currículo',
        href: '/signup',
        note: 'Você escolhe a vaga, revisa cada frase sugerida e decide o que fica.',
        signedIn: true,
      },
    },
    {
      id: 'conversa',
      title: 'Entrevistas que não viram proposta',
      symptom: 'O gestor diz “gostei muito” e some.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Depois de cada entrevista, escreva as perguntas que ouviu e a resposta que deu. Em três ou quatro conversas o padrão aparece: a mesma pergunta sem exemplo, a pretensão que muda de uma ligação para outra, o motivo da saída contado de um jeito confuso.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Escolha a pergunta em que você mais travou.',
            'Prepare um caso real com começo, o que você fez e o resultado.',
            'Conte em voz alta, no celular, em até dois minutos.',
            'Use na próxima entrevista e anote se funcionou.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Peça retorno com uma pergunta fácil de responder: “Teve algum requisito em que outro candidato estava mais forte?”. Nem todo mundo responde, mas quem responde costuma ser útil.',
        },
      ],
    },
    {
      id: 'ritmo',
      title: 'Um jeito de não se esgotar',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Mude uma coisa por vez, por duas semanas. Quem troca currículo, área e pretensão no mesmo dia não descobre o que ajudou.',
        },
        {
          kind: 'paragraph',
          text: 'Se o dinheiro está apertado, aceite um trabalho provisório sem culpa e reserve dois horários fixos na semana para a busca. E se a tristeza não passa, procure a UBS do bairro: busca de emprego longa pesa na saúde.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Quanto tempo demora para conseguir emprego?',
      answer:
        'Varia demais por área, cargo e cidade para um número único ajudar. O que dá para acompanhar é se as respostas aumentam depois de cada ajuste.',
    },
    {
      question: 'Devo aceitar um cargo abaixo do anterior?',
      answer:
        'Pode ser uma boa saída se o salário cobre as contas e a função mantém você perto da sua área. Combine com você mesmo quando vai rever a decisão.',
    },
    {
      question: 'Mandar mais currículos resolve?',
      answer:
        'Só quando a taxa de resposta já é boa. Se três em cada cem respondem, dobrar o volume dobra o cansaço.',
    },
    {
      question: 'Conto na entrevista que estou desempregado há meses?',
      answer:
        'Conte de forma curta, diga o que fez no período e volte para a vaga. Data escondida costuma aparecer na checagem.',
    },
  ],
  sources: [
    {
      id: 'ibge',
      title: 'PNAD Contínua Trimestral, 3º trimestre de 2026',
      publisher: 'IBGE',
      url: 'https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/48657-pnad-continua-trimestral-desocupacao-cai-em-8-das-27-ufs-no-3-trimestre-de-2026',
      date: '2026-12-21',
    },
    {
      id: 'clt',
      title: 'CLT, artigo 442-A: exigência de experiência prévia',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
  ],
  related: ['gupy-como-funciona', 'fale-sobre-voce', 'linkedin-para-conseguir-emprego'],
  queries: [
    'não consigo emprego o que fazer',
    'não consigo emprego',
    'não consigo emprego na minha área',
    'quanto tempo demora para conseguir emprego',
  ],
};
