import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_GOLPE_VAGA: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'golpe-vaga-de-emprego',
  title: 'Golpe da vaga de emprego: sinais e o que fazer se caiu',
  description:
    'Golpe da vaga de emprego por WhatsApp, Telegram ou LinkedIn: como conferir a empresa em dez minutos, o que nunca enviar e o que fazer se já pagou um Pix.',
  h1: 'Golpe da vaga de emprego: sinais e o que fazer',
  crumb: 'Golpe da vaga',
  eyebrow: 'Segurança',
  lead: 'O golpe da vaga de emprego chega quando você mais quer que seja verdade. Um roteiro de checagem ajuda a decidir com a cabeça fria.',
  short: {
    text: 'Empresa que contrata não cobra taxa, curso, exame nem uniforme. Antes de responder, procure a vaga no site oficial e ligue para o telefone que está lá, sem usar o contato da mensagem. Se você já fez um Pix, conteste no aplicativo do banco no mesmo dia. O pedido de devolução precisa sair em até 80 dias.',
    table: {
      caption: 'O que pedem e o que isso indica',
      head: ['Pedido', 'Leitura'],
      rows: [
        ['Pix para reservar a vaga', 'Golpe'],
        ['Curso pago obrigatório', 'Golpe ou venda disfarçada'],
        ['Selfie com documento antes da entrevista', 'Pare e confirme com a empresa'],
        ['Curtir vídeos e depois depositar', 'Golpe das tarefas'],
        ['CPF na proposta formal, depois das entrevistas', 'Normal, confirme o canal'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Procurar vagas com a origem visível',
    href: '/signup',
    note: 'Cada vaga traz link para a página onde foi publicada, para você conferir quem anuncia.',
    signedIn: true,
  },
  sections: [
    {
      id: 'roteiro',
      title: 'Dez minutos de checagem',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Digite você mesmo o endereço da empresa e abra a página de carreiras.',
            'Procure a vaga pelo nome. Se não estiver lá, ligue para o número do site e pergunte.',
            'Confira o domínio do e-mail: “rh@empresa-vagas.com” não é o mesmo que “@empresa.com.br”.',
            'Consulte o CNPJ na página da Receita Federal e veja se a atividade faz sentido.',
            'Procure a pessoa que escreveu e veja se ela trabalha mesmo na empresa.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Uma empresa real não se ofende com essa checagem. Quem pressiona com “a vaga fecha em 20 minutos” conta com a sua pressa.',
        },
      ],
    },
    {
      id: 'roteiros',
      title: 'Os formatos que mais se repetem',
      symptom: 'A mensagem veio de um número desconhecido, com salário alto e sem entrevista.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A Gupy lista entre os golpes comuns a taxa de cadastro, o valor para começar a trabalhar e o curso que seria pré-requisito da vaga. Ela afirma que não cobra nada do candidato em nenhuma etapa.',
          sourceIds: ['gupy'],
        },
        {
          kind: 'paragraph',
          text: 'Há também o golpe das tarefas: você ganha R$ 15 por curtir vídeos, recebe de verdade no primeiro dia e, no terceiro, precisa depositar para liberar o saldo. O primeiro pagamento é a isca.',
        },
        {
          kind: 'paragraph',
          text: 'Outro usa o nome de uma empresa conhecida e marca entrevista por videochamada só para capturar o seu rosto junto com o documento. Pergunte antes por que a imagem é necessária e onde ela fica guardada.',
        },
      ],
    },
    {
      id: 'dados',
      title: 'O que mandar em cada fase',
      symptom: 'Pediram RG, comprovante e dados bancários no primeiro contato.',
      blocks: [
        {
          kind: 'table',
          caption: 'Dados por etapa',
          head: ['Momento', 'O que é razoável'],
          rows: [
            ['Inscrição', 'Nome, cidade, e-mail, telefone, currículo'],
            ['Entrevista', 'Referências, portfólio, pretensão'],
            ['Proposta aceita', 'CPF, documentos e conta para salário'],
            ['Nunca', 'Senha, código recebido por SMS, foto do cartão'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Tire do currículo RG, CPF, endereço completo e nome dos filhos. Nenhum recrutador precisa disso para chamar você.',
        },
      ],
      action: {
        label: 'Montar um currículo sem dados demais',
        href: '/signup',
        note: 'O modelo leva contato, cidade e experiência. Documento fica para a contratação.',
        signedIn: true,
      },
    },
    {
      id: 'caiu',
      title: 'Já paguei ou já mandei meus documentos',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Conteste o Pix no aplicativo do banco, na opção do Mecanismo Especial de Devolução. O Banco Central só aceita contestar transações feitas há no máximo 80 dias. A devolução depende de haver saldo na conta de quem recebeu, então cada hora conta.',
          sourceIds: ['med'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Conteste o Pix e anote o protocolo.',
            'Salve conversas, comprovantes, números e links antes que apaguem.',
            'Registre boletim de ocorrência na delegacia ou na delegacia online do seu estado.',
            'Troque a senha do e-mail e do gov.br se você clicou em algum link.',
            'Avise a empresa que teve o nome usado e denuncie o anúncio na plataforma.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Se mandou documento, acompanhe no Registrato, do Banco Central, se abriram conta ou crédito no seu nome.',
        },
        {
          kind: 'paragraph',
          text: 'Não caia no segundo golpe: aparece alguém que “recupera o dinheiro” mediante uma taxa.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Empresa pode pedir pagamento de exame admissional?',
      answer:
        'O exame admissional é por conta do empregador. Se pedirem para você pagar e receber depois, desconfie.',
    },
    {
      question: 'Vaga por WhatsApp é sempre golpe?',
      answer:
        'Não. Muita empresa pequena contrata assim. O que decide é se dá para confirmar a vaga por outro canal da própria empresa.',
    },
    {
      question: 'Como denunciar uma vaga falsa no LinkedIn?',
      answer: 'Abra o anúncio, toque nos três pontos e escolha denunciar. Guarde um print antes.',
    },
    {
      question: 'O banco sempre devolve?',
      answer: 'Não. Ele analisa o caso e só devolve o que encontrar na conta que recebeu.',
    },
  ],
  sources: [
    {
      id: 'gupy',
      title: 'Vagas falsas: aprenda como identificar golpes',
      publisher: 'Gupy',
      url: 'https://www.gupy.io/blog-do-emprego/vagas-falsas',
      date: '2026-12-21',
    },
    {
      id: 'med',
      title: 'Guia de implementação dos procedimentos de devolução no Pix',
      publisher: 'Banco Central do Brasil',
      url: 'https://www.bcb.gov.br/content/estabilidadefinanceira/pix/Guia_MED.pdf',
      date: '2026-12-21',
    },
  ],
  related: ['linkedin-para-conseguir-emprego', 'vagas-home-office', 'recolocacao-profissional'],
  queries: [
    'golpe vaga de emprego',
    'vaga falsa linkedin',
    'vaga falsa de emprego',
    'como denunciar vaga falsa',
  ],
};
