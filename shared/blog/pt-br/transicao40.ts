import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_TRANSICAO_40: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'transicao-de-carreira-aos-40',
  title: 'Transição de carreira aos 40: parta do que você já fez',
  description:
    'Transição de carreira aos 40 anos sem começar do zero: como achar funções vizinhas, testar antes de sair, escolher um curso e explicar a mudança.',
  h1: 'Transição de carreira aos 40: parta do que você já fez',
  crumb: 'Transição aos 40',
  eyebrow: 'Mudança de carreira',
  lead: 'Na transição de carreira aos 40, você parte de vinte anos de problemas resolvidos. A mudança que dá certo costuma levar parte deles junto.',
  short: {
    text: 'Procure primeiro funções vizinhas, em que metade do trabalho você já conhece. Leia vinte vagas e marque o que falta. Teste por algumas semanas com um projeto pequeno antes de pedir demissão. Escolha curso só depois de ver o que as vagas pedem. No currículo, explique a mudança em duas linhas.',
    table: {
      caption: 'Três tamanhos de mudança',
      head: ['Mudança', 'Exemplo', 'Esforço'],
      rows: [
        ['Mesma função, outro setor', 'Compras no varejo para compras em hospital', 'Menor'],
        ['Outra função, mesmo setor', 'Enfermeira para auditoria de contas médicas', 'Médio'],
        ['Outra função e outro setor', 'Bancário para desenvolvedor', 'Maior'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Descobrir funções próximas da sua',
    href: '/signup',
    note: 'O serviço lê a sua experiência e sugere cargos em que ela conta, com vagas abertas para cada um.',
    signedIn: true,
  },
  sections: [
    {
      id: 'vizinhas',
      title: 'Comece pelas funções vizinhas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Liste dez tarefas do seu trabalho atual e risque as que você não quer mais fazer. O que sobra é a matéria-prima. Uma coordenadora de loja que gosta de escala, treinamento e meta pode ir para operações, trade marketing ou treinamento corporativo.',
        },
        {
          kind: 'paragraph',
          text: 'Procure essas tarefas entre aspas nos sites de vagas, sem o nome do cargo. Os títulos que aparecem mostram caminhos que você talvez não conheça. A Classificação Brasileira de Ocupações também descreve atividades por ocupação e ajuda a achar nomes parecidos.',
        },
      ],
    },
    {
      id: 'teste',
      title: 'Teste antes de sair do emprego',
      symptom: 'Você está cansado e quer mudar tudo na segunda-feira.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cansaço da empresa e cansaço da profissão parecem a mesma coisa para quem está sentindo. Converse com três pessoas que fazem o trabalho novo e peça que descrevam a última terça-feira delas. É aí que aparecem as planilhas, os plantões e o cliente difícil.',
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Um projeto de fim de semana para alguém conhecido, com entrega e prazo.',
            'Um pedido ao seu gestor para participar de uma tarefa da outra área.',
            'Um curso curto, de até 40 horas, antes de qualquer pós.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Se depois de seis semanas você ainda quer, siga. Se perdeu a vontade, custou barato descobrir.',
        },
      ],
    },
    {
      id: 'curso',
      title: 'Curso: só o que as vagas pedem',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Copie os requisitos de vinte vagas da função nova e conte quais se repetem. Uma certificação que aparece em catorze merece investimento. Um MBA que aparece em uma pode esperar.',
        },
        {
          kind: 'paragraph',
          text: 'Antes de pagar, veja o que existe de graça. O MEC informa que Senai e Senac precisam aplicar dois terços da receita líquida em cursos gratuitos. A Escola do Trabalhador 4.0, do Ministério do Trabalho com a Microsoft, tem trilhas online de tecnologia.',
          sourceIds: ['mec', 'escola'],
        },
        {
          kind: 'paragraph',
          text: 'Desconfie de curso que promete emprego garantido. Peça para falar com dois ex-alunos da sua idade e pergunte onde trabalham hoje.',
        },
      ],
    },
    {
      id: 'dinheiro',
      title: 'A conta da mudança',
      symptom: 'O salário da vaga nova é 30% menor.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Escreva o gasto fixo da casa e o menor salário que cobre isso. Depois calcule quantos meses a reserva aguenta a diferença. Com R$ 1.500 a menos por mês e R$ 18 mil guardados, você tem um ano para voltar ao patamar anterior.',
        },
        {
          kind: 'paragraph',
          text: 'Negocie outras coisas além do salário: revisão em seis meses, trabalho remoto em alguns dias, título do cargo.',
        },
      ],
    },
    {
      id: 'explicar',
      title: 'Como contar a mudança',
      blocks: [
        {
          kind: 'compare',
          weak: 'Busco novos desafios em uma área com a qual me identifico.',
          strong:
            'Coordenei lojas por 12 anos e cuidei de escala, estoque e treinamento de 35 pessoas. Agora procuro uma vaga de operações, onde uso as mesmas três coisas.',
        },
        {
          kind: 'paragraph',
          text: 'Na entrevista, diga por que agora, o que já fez para se preparar e qual parte da sua experiência resolve o problema deles. Um minuto basta. Não peça desculpas pela idade nem fale mal da profissão antiga.',
        },
        {
          kind: 'paragraph',
          text: 'Requisito de anos de experiência assusta quem muda. Pela CLT, a empresa não pode exigir mais de seis meses comprovados no mesmo tipo de atividade. Muitas pedem mesmo assim, então o que convence é mostrar trabalho parecido já feito.',
          sourceIds: ['clt'],
        },
      ],
      action: {
        label: 'Reescrever o currículo para a nova função',
        href: '/signup',
        note: 'A mesma experiência ganha outra ordem, com os fatos que interessam à função escolhida.',
        signedIn: true,
      },
    },
  ],
  faq: [
    {
      question: 'É tarde para mudar aos 40?',
      answer:
        'Você tem mais de vinte anos de trabalho pela frente. A pergunta útil é quanto custa a mudança e quanto tempo você aguenta esse custo.',
    },
    {
      question: 'Preciso de outra faculdade?',
      answer:
        'Só se a profissão é regulamentada, como enfermagem ou engenharia. Para o resto, veja o que as vagas exigem.',
    },
    {
      question: 'Aceito vaga júnior?',
      answer:
        'Pleno em função vizinha é mais comum do que parece. Júnior faz sentido quando a mudança é total e a conta fecha.',
    },
    {
      question: 'Conto para o meu chefe?',
      answer:
        'Não antes de ter uma proposta assinada, salvo se existe chance real de mudar de área dentro da empresa.',
    },
  ],
  sources: [
    {
      id: 'mec',
      title: 'Todos os cursos oferecidos pelo Senai e Senac são gratuitos?',
      publisher: 'Ministério da Educação',
      url: 'https://www.gov.br/mec/pt-br/acesso-a-informacao/perguntas-frequentes/acordo-de-gratuidade/todos-os-cursos-oferecidos-por',
      date: '2026-12-21',
    },
    {
      id: 'escola',
      title: 'Escola do Trabalhador 4.0 amplia oferta de cursos gratuitos',
      publisher: 'Ministério do Trabalho e Emprego',
      url: 'https://www.gov.br/trabalho-e-emprego/pt-br/noticias-e-conteudo/2026/fevereiro/escola-do-trabalhador-4-0-amplia-oferta-de-cursos-gratuitos-em-tecnologia-e-inteligencia-artificial',
      date: '2026-12-21',
    },
    {
      id: 'clt',
      title: 'CLT, artigo 442-A: limite de seis meses de experiência',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
  ],
  related: ['emprego-depois-dos-50', 'nao-consigo-emprego', 'pedido-de-demissao'],
  queries: [
    'transição de carreira aos 40 anos',
    'transição de carreira',
    'mudança de carreira aos 40',
    'mudança de carreira aos 30',
  ],
};
