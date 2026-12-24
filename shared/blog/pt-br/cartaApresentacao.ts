import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_CARTA_APRESENTACAO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'carta-de-apresentacao',
  title: 'Carta de apresentação para emprego: curta e específica',
  description:
    'Carta de apresentação para vaga de emprego em poucas linhas: quando vale escrever, estrutura simples, modelos por e-mail e para o campo do site da vaga.',
  h1: 'Carta de apresentação para emprego: curta e específica',
  crumb: 'Carta de apresentação',
  eyebrow: 'Candidatura',
  lead: 'No Brasil, muita vaga nem pede carta de apresentação. Quando há um campo aberto ou um e-mail de verdade, oito linhas certas fazem alguém abrir o currículo.',
  short: {
    text: 'Escreva quando houver espaço para isso ou quando algo no currículo precisar de explicação. Diga qual é a vaga, um caso parecido com o que ela pede, por que aquela empresa e quando pode conversar. Meia página é o limite. Se a carta serve para outra empresa sem mudar nada, ainda não está pronta.',
    table: {
      caption: 'Vale a pena escrever?',
      head: ['Situação', 'Resposta'],
      rows: [
        ['Candidatura por e-mail', 'Sim, no corpo da mensagem'],
        ['Campo “por que esta vaga?”', 'Sim, cinco linhas'],
        ['Mudança de área ou de cidade', 'Sim, explica o que o currículo não explica'],
        ['Inscrição em um clique', 'Não há onde ler'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Escrever a carta a partir do seu currículo',
    href: '/signup',
    note: 'O rascunho usa só os fatos confirmados. Você muda o que quiser antes de enviar.',
    signedIn: true,
  },
  sections: [
    {
      id: 'partes',
      title: 'Quatro partes, uma por parágrafo',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'A vaga e onde você viu.',
            'Um caso seu que lembra o trabalho pedido.',
            'O que chamou a sua atenção naquela empresa.',
            'Disponibilidade e contato.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'O segundo parágrafo é o que decide. Se tiver tempo para revisar só um, revise esse.',
        },
      ],
    },
    {
      id: 'modelos',
      title: 'Três modelos para adaptar',
      symptom: 'Você abriu o documento e parou em “Venho por meio desta”.',
      blocks: [
        {
          kind: 'example',
          title: 'Carta simples por e-mail',
          text: 'Assunto: Vaga de auxiliar de farmácia, loja Boa Viagem\n\nOlá, Patrícia.\nVi no site da rede a vaga para a loja de Boa Viagem. Trabalhei três anos no balcão de uma farmácia de bairro, com cerca de 90 atendimentos por dia, controle de validade e lançamento no sistema.\nMoro a quinze minutos da loja e posso fazer o turno da noite, que o anúncio pede.\nO currículo está anexo. Consigo conversar qualquer dia depois das 14h.\nJanaína Melo, (81) 90000-0000',
          why: 'Responde às duas dúvidas da vaga: experiência de balcão e horário.',
        },
        {
          kind: 'example',
          title: 'Campo aberto do site',
          text: 'A vaga pede alguém para organizar o almoxarifado do zero. Fiz isso em 2023 numa transportadora com 1.400 itens: endereçamos as prateleiras e o tempo de separação caiu de 12 para 5 minutos. Quero repetir numa operação maior, e vocês abriram a segunda unidade este ano.',
          why: 'Cabe em cinco linhas e já entra no caso.',
        },
        {
          kind: 'example',
          title: 'Mudança de cidade',
          text: 'Estou me mudando para Florianópolis em fevereiro, com moradia definida. Por isso me candidato agora, mesmo com endereço de Uberlândia no currículo. Posso fazer as entrevistas por vídeo e começar no dia 9.',
          why: 'Tira a objeção antes que ela apareça.',
        },
      ],
    },
    {
      id: 'cortar',
      title: 'Frases para apagar',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            '“Venho por meio desta apresentar meu interesse”.',
            '“Sou uma pessoa proativa, dinâmica e comprometida”.',
            '“Acredito que posso agregar muito valor”.',
            'O currículo repetido em forma de texto.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Tenho grande interesse em fazer parte desta conceituada empresa.',
          strong:
            'Compro na loja da Rua Augusta há anos e reparei que vocês passaram a montar bicicleta na hora. É o que eu faço desde 2018.',
        },
      ],
    },
    {
      id: 'fora',
      title: 'Vaga fora do Brasil',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Em alguns países a carta ainda é esperada. No Reino Unido, o serviço público de carreiras recomenda mandar uma sempre que a candidatura for por currículo, com três a cinco parágrafos, e dirigida à pessoa certa.',
          sourceIds: ['ncs'],
        },
      ],
      action: {
        label: 'Ajustar carta e currículo para a mesma vaga',
        href: '/signup',
        note: 'Os dois textos precisam contar a mesma história, com as mesmas datas.',
        signedIn: true,
      },
    },
    {
      id: 'enviar',
      title: 'Antes de enviar',
      blocks: [
        {
          kind: 'checklist',
          title: 'Confira',
          items: [
            'O nome da empresa e o da pessoa estão certos.',
            'A vaga aparece no assunto.',
            'O arquivo tem o seu nome.',
            'Não sobrou nada da carta anterior.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Carta e e-mail são a mesma coisa?',
      answer: 'No Brasil, quase sempre. O texto vai no corpo da mensagem e o currículo, no anexo.',
    },
    {
      question: 'A quem me dirijo se não há nome?',
      answer: '“Olá, equipe de recrutamento” resolve. Evite “Prezados senhores”.',
    },
    {
      question: 'Falo da pretensão salarial?',
      answer: 'Só se o anúncio pedir. Ponha a faixa e o regime em uma linha.',
    },
    {
      question: 'Pode ser escrita com IA?',
      answer:
        'Como rascunho. O motivo e o caso precisam ser seus, ou a carta fica igual à de todo mundo.',
    },
  ],
  sources: [
    {
      id: 'ncs',
      title: 'How to write a cover letter',
      publisher: 'National Careers Service, Reino Unido',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/covering-letter',
      date: '2026-12-21',
    },
  ],
  related: ['curriculo-com-ia', 'como-fazer-curriculo-ats', 'transicao-de-carreira-aos-40'],
  queries: [
    'carta de apresentação para vaga de emprego',
    'carta de apresentação simples pronta',
    'carta de apresentação para emprego',
    'carta de apresentação',
  ],
};
