import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_RECOLOCACAO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'recolocacao-profissional',
  title: 'Recolocação profissional: quando pagar e o que conferir',
  description:
    'Recolocação profissional vale o preço? O que uma consultoria faz, a diferença para o headhunter, cláusulas para ler no contrato e quando dá para ir sozinho.',
  h1: 'Recolocação profissional: quando pagar e o que conferir',
  crumb: 'Recolocação',
  eyebrow: 'Serviços',
  lead: 'Na recolocação profissional, pagar por ajuda pode fazer sentido. Pagar por uma promessa de emprego, nunca. A diferença costuma estar escrita no contrato, ou faltando nele.',
  short: {
    text: 'Consultoria de recolocação trabalha para você: currículo, posicionamento, treino e plano de busca. Headhunter trabalha para a empresa e não cobra do candidato. Antes de pagar, peça a lista do que será entregue, o prazo, quem vai atender e como cancelar. Se garantem vaga, saia.',
    table: {
      caption: 'Quem paga quem',
      head: ['Serviço', 'Quem paga'],
      rows: [
        ['Headhunter e consultoria de seleção', 'A empresa que contrata'],
        ['Recolocação individual', 'Você'],
        ['Outplacement', 'A empresa que demitiu'],
        ['Agência pública de emprego, Sine', 'Ninguém'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Começar pela parte gratuita',
    href: '/signup',
    note: 'Envie o currículo e veja quais vagas combinam com ele antes de decidir se precisa de um serviço pago.',
    signedIn: true,
  },
  sections: [
    {
      id: 'faz',
      title: 'O que uma boa consultoria entrega',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Uma conversa longa sobre o que você quer e o que o mercado aceita.',
            'Currículo e perfil reescritos com você, sem fatos inventados.',
            'Uma lista de empresas e pessoas, montada junto.',
            'Treino de entrevista com alguém que já contratou na sua área.',
            'Encontros com data, para cobrar o que foi combinado.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Ela não entrega vaga. Quem contrata é a empresa, e nenhuma consultoria controla isso.',
        },
      ],
    },
    {
      id: 'promessa',
      title: 'Frases que são sinal de alerta',
      symptom: '“Temos vagas ocultas esperando o seu perfil.”',
      blocks: [
        {
          kind: 'table',
          caption: 'Traduzindo a promessa',
          head: ['O que dizem', 'O que perguntar'],
          rows: [
            ['Garantimos entrevistas', 'Quantas, com quem, e o que acontece se não houver?'],
            ['Vagas exclusivas', 'Pode citar duas publicadas por seus clientes no mês passado?'],
            ['Selecionamos poucos', 'Por que a proposta vence hoje?'],
            ['Uma empresa se interessou por você', 'Qual? Posso falar com ela antes de pagar?'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'A última é um golpe conhecido: a vaga some depois do pagamento.',
        },
      ],
    },
    {
      id: 'contrato',
      title: 'O que ler antes de assinar',
      symptom: 'Você assinou na primeira reunião, no calor da conversa.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pelo Código de Defesa do Consumidor, o que foi anunciado com precisão obriga quem vende e passa a fazer parte do contrato. Guarde o anúncio e as mensagens.',
          sourceIds: ['cdc'],
        },
        {
          kind: 'paragraph',
          text: 'Se você contratou fora do estabelecimento, como por telefone ou internet, pode desistir em sete dias e receber tudo de volta. Assinou no escritório deles? Aí vale o que o contrato diz sobre cancelamento, então leia essa cláusula primeiro.',
          sourceIds: ['cdc'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Entregas em lista, com quantidade de encontros.',
            'Nome de quem atende você.',
            'Prazo e o que acontece quando ele acaba.',
            'Multa de cancelamento.',
            'Uso dos seus dados e do seu currículo.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Leve para casa. Se o desconto só vale até o fim da reunião, o preço cheio era só encenação.',
        },
      ],
    },
    {
      id: 'sozinho',
      title: 'Quando dá para fazer sozinho',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Se você tem respostas e entrevistas, falta só um ajuste, e uma sessão avulsa de treino resolve por bem menos que um pacote. Se está no nível operacional ou técnico, Sine, sites de vagas e indicação dão conta.',
        },
        {
          kind: 'paragraph',
          text: 'O pacote rende mais para quem ficou muito tempo na mesma empresa, disputa cargo de gestão ou precisa mudar de área e não sabe como se apresentar.',
        },
      ],
      action: {
        label: 'Organizar a busca por conta própria',
        href: '/signup',
        note: 'Vagas, currículo e retornos ficam no mesmo lugar, e cada candidatura só sai quando você clica.',
        signedIn: true,
      },
    },
    {
      id: 'outplacement',
      title: 'Foi demitido? Pergunte pelo outplacement',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Algumas empresas pagam o serviço para quem sai, principalmente em cortes grandes. Se ninguém ofereceu, pergunte ao RH na conversa da rescisão. Pode ser mais fácil de aprovar do que dinheiro.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Headhunter pode cobrar de mim?',
      answer:
        'O modelo é pago pela empresa contratante. Se a mesma pessoa oferece a vaga e cobra você por um curso, desconfie.',
    },
    {
      question: 'Quanto custa uma recolocação?',
      answer:
        'Varia muito, e parte das empresas cobra percentual do futuro salário. Compare pelo número de encontros e pelo que sai pronto de cada um.',
    },
    {
      question: 'Onde reclamar?',
      answer:
        'No Procon do seu estado e no consumidor.gov.br. Leve contrato, comprovantes e o anúncio.',
    },
    {
      question: 'O Sine serve para cargo de escritório?',
      answer:
        'Tem menos vagas desse tipo, mas é gratuito e o cadastro também é usado no seguro-desemprego.',
    },
  ],
  sources: [
    {
      id: 'cdc',
      title: 'Código de Defesa do Consumidor, artigos 30 e 49',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm',
      date: '2026-12-21',
    },
  ],
  related: ['golpe-vaga-de-emprego', 'nao-consigo-emprego', 'banco-de-talentos'],
  queries: [
    'recolocação profissional',
    'recolocação profissional para executivos',
    'recolocação profissional significado',
    'empresa de recolocação profissional',
  ],
};
