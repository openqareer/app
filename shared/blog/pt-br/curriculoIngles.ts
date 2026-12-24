import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: brasileiros que se candidatam a vagas fora do país ou em multinacionais. Fontes conferidas em 21/12/2026. */
export const PT_BR_CURRICULO_INGLES: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'curriculo-em-ingles',
  title: 'Currículo em inglês para vagas internacionais: guia',
  description:
    'Currículo em inglês sem tradução literal: o que cortar do modelo brasileiro, como traduzir cargos e cursos, verbos que ajudam e um exemplo antes e depois.',
  h1: 'Currículo em inglês para vagas internacionais',
  crumb: 'Currículo em inglês',
  eyebrow: 'Currículo',
  lead: 'Um currículo em inglês traduzido linha por linha continua brasileiro, só que com palavras inglesas. O leitor de fora espera outra ordem e menos dados pessoais.',
  short: {
    text: 'Tire CPF, RG, foto, idade e estado civil. Comece com duas linhas sobre o que você faz e siga com experiência em frases que abrem com um verbo no passado. Explique empresas e cursos que ninguém conhece fora. Escreva o nível real de inglês. Use Letter para os Estados Unidos e A4 para a Europa.',
    table: {
      caption: 'O que muda na versão em inglês',
      head: ['No Brasil', 'Em inglês'],
      rows: [
        ['Dados pessoais completos', 'Nome, cidade, e-mail, telefone, LinkedIn'],
        ['Objetivo', 'Summary de duas linhas'],
        ['Responsável por', 'Led, built, reduced, trained'],
        ['Superior completo', 'Bachelor’s degree in'],
        ['03/04/2025', 'April 2025'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Criar uma versão para uma vaga em inglês',
    href: '/signup',
    note: 'Você parte da experiência já confirmada e revisa o texto antes de enviar.',
    signedIn: true,
  },
  sections: [
    {
      id: 'cortar',
      title: 'O que sai',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O serviço público de carreiras do Reino Unido orienta a não colocar idade, data de nascimento, estado civil nem nacionalidade, e a ficar em até duas páginas. Nos Estados Unidos, uma página é o costume para quem tem menos de dez anos de experiência.',
          sourceIds: ['ncs'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Foto, CPF, RG, título de eleitor, CNH que a vaga não pede.',
            'Endereço com rua e número: cidade e país bastam.',
            '“Disponibilidade para início imediato”.',
            'Ensino médio, se você tem faculdade.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Autorização de trabalho pode entrar quando ajuda: “EU citizen” se você tem o passaporte. Se precisa de visto, diga a verdade quando o formulário perguntar.',
        },
      ],
    },
    {
      id: 'traduzir',
      title: 'Cargos, cursos e empresas',
      symptom: 'Você não sabe como se diz “analista pleno”.',
      blocks: [
        {
          kind: 'table',
          caption: 'Traduções que costumam confundir',
          head: ['Em português', 'Em inglês'],
          rows: [
            ['Analista pleno', 'Analyst, ou Mid-level Analyst'],
            ['Coordenador', 'Team Lead, ou Coordinator se não havia equipe'],
            ['Gerente', 'Manager'],
            ['Estagiário', 'Intern'],
            ['Tecnólogo', 'Associate-level degree, com a duração em anos'],
            ['Pós-graduação lato sensu', 'Postgraduate certificate, 360 hours'],
            ['TCC', 'Final project'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Não aumente o cargo na tradução. “Head of” no lugar de “coordenador” não resiste à checagem de referências.',
        },
        {
          kind: 'paragraph',
          text: 'Descreva a empresa em poucas palavras quando ela não é conhecida fora: “regional supermarket chain, 38 stores”. O leitor entende o tamanho do que você fez.',
        },
      ],
    },
    {
      id: 'frases',
      title: 'Frases que abrem com o que você fez',
      blocks: [
        {
          kind: 'compare',
          weak: 'Responsible for the sector of accounts payable and participation in projects of improvement.',
          strong:
            'Processed 900 supplier invoices a month and cut late payments from 7% to 2% by changing the approval order.',
        },
        {
          kind: 'paragraph',
          text: '“Actually”, “pretend” e “assist” são armadilhas para quem traduz de cabeça. Leia cada frase perguntando: um colega estrangeiro entenderia sem me conhecer?',
        },
        {
          kind: 'example',
          title: 'Uma experiência completa em inglês',
          text: 'Logistics Analyst, Grupo Serra Azul (food distributor, 420 employees), Recife, Brazil\nMarch 2021 to June 2025\nPlanned 25 delivery routes a day across three states.\nMoved the team from spreadsheets to a routing tool; fuel cost per delivery fell 11%.\nTrained six new analysts.',
          why: 'Diz onde, para quem e com que efeito. As datas têm o mês por extenso, que não se confunde.',
        },
      ],
      action: {
        label: 'Conferir o que falta para a vaga',
        href: '/signup',
        note: 'A comparação aponta requisitos do anúncio que não aparecem no seu currículo.',
        signedIn: true,
      },
    },
    {
      id: 'nivel',
      title: 'Quanto inglês declarar',
      symptom: 'Você escreveu “avançado” e marcaram a entrevista em inglês.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Use o que você consegue fazer: “Working proficiency: daily written communication and weekly calls with a US team”. Se nunca trabalhou em inglês, diga “intermediate, B1” e cite o teste, se tiver.',
        },
        {
          kind: 'paragraph',
          text: 'Declarar menos do que sabe também atrapalha. Se você lê documentação e escreve e-mails sem tradutor, escreva isso.',
        },
      ],
    },
    {
      id: 'revisar',
      title: 'Quem deve revisar',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Passe um corretor para erros de ortografia.',
            'Peça a alguém que trabalha em inglês para ler em voz alta.',
            'Confira se datas e cargos batem com o LinkedIn.',
            'Salve em PDF com nome simples: Ana_Lima_Resume.pdf.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Como se preparar para a entrevista em inglês',
              href: '/pt-br/blog/entrevista-em-ingles',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Resume ou CV?',
      answer:
        'Nos Estados Unidos e no Canadá, resume. No Reino Unido e em boa parte da Europa, CV. Para uma vaga comum, o conteúdo é parecido.',
    },
    {
      question: 'Posso usar tradutor automático?',
      answer:
        'Pode como rascunho. Cargos e siglas brasileiras saem errados com frequência, então revise linha por linha.',
    },
    {
      question: 'Preciso traduzir o diploma?',
      answer:
        'Para se candidatar, não. Tradução juramentada aparece depois, em visto ou validação.',
    },
    {
      question: 'Coloco pretensão em dólar?',
      answer: 'Só se pedirem. Deixe para o formulário ou para a primeira conversa.',
    },
  ],
  sources: [
    {
      id: 'ncs',
      title: 'How to write a CV',
      publisher: 'National Careers Service, Reino Unido',
      url: 'https://nationalcareers.service.gov.uk/careers-advice/cv-sections',
      date: '2026-12-21',
    },
  ],
  related: ['entrevista-em-ingles', 'vagas-em-dolar-para-brasileiros', 'curriculo-com-ia'],
  queries: [
    'curriculo em ingles',
    'curriculo em ingles modelo',
    'currículo em inglês tradução',
    'curriculo em ingles como escreve',
  ],
};
