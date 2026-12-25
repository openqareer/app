import type { LocalizedGuide } from '../../guides/localized';

export const PT_BR_VAGAS_EM_DOLAR: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'vagas-em-dolar-para-brasileiros',
  title: 'Vagas em dólar para brasileiros: onde e como buscar',
  description:
    'Vagas em dólar para brasileiros que moram no Brasil: onde procurar, o que conferir no anúncio, currículo em inglês e sinais de golpe.',
  h1: 'Vagas em dólar para brasileiros: como buscar com cuidado',
  crumb: 'Vagas em dólar',
  eyebrow: 'Trabalho remoto',
  lead: 'Nas vagas em dólar para brasileiros, “remoto” não significa que a empresa contrata de qualquer país. A primeira tarefa é separar as vagas abertas para quem mora no Brasil das que só parecem abertas.',
  short: {
    text: 'Procure nas páginas de carreira das empresas, além dos agregadores, e leia no anúncio de quais países aceitam candidatos. Prepare currículo em inglês com resultados concretos. Antes de aceitar, entenda o tipo de contrato e como vai declarar a renda, e desconfie de qualquer pedido de pagamento.',
    table: {
      caption: 'O que conferir no anúncio',
      head: ['Item', 'Pergunta'],
      rows: [
        ['Local', 'Aceitam residentes no Brasil ou na América Latina?'],
        ['Contrato', 'Emprego, prestador de serviço ou intermediária?'],
        ['Horário', 'Quantas horas precisam coincidir com a equipe?'],
        ['Pagamento', 'Moeda, data e quem arca com as taxas?'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver vagas remotas com fonte e data',
    href: '/signup',
    note: 'O serviço reúne vagas de páginas de carreira e fontes abertas. Cada uma mostra a fonte e a data.',
    signedIn: true,
  },
  sections: [
    {
      id: 'onde',
      title: 'Onde procurar',
      symptom: 'Você só vê anúncios repetidos em agregadores.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Páginas de carreira de empresas que já trabalham com equipes distribuídas.',
            'Plataformas de vagas remotas, filtrando pela região.',
            'Contatos que já trabalham para fora.',
            'Comunidades da sua área, com atenção a quem publica.',
          ],
        },
      ],
    },
    {
      id: 'anuncio',
      title: 'Leia o local antes de adaptar o currículo',
      symptom: 'Você se candidata e recebe recusa por causa do país.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Expressões como “US only” ou “must be authorized to work in the US” costumam indicar que a vaga não está aberta para quem só pode trabalhar a partir do Brasil. “LATAM”, “Brazil” ou “anywhere” são sinais melhores, mas confirme na primeira conversa.',
        },
      ],
      action: {
        label: 'Encontrar vagas que combinam com seu currículo',
        href: '/signup',
        note: 'O serviço calcula o quanto cada vaga combina com sua experiência e junta duplicatas.',
        signedIn: true,
      },
    },
    {
      id: 'curriculo',
      title: 'Currículo e entrevista em inglês',
      symptom: 'Seu currículo é uma tradução literal do português.',
      blocks: [
        {
          kind: 'compare',
          weak: 'Responsible for activities of the commercial area.',
          strong:
            'Grew renewals in a portfolio of 40 accounts by introducing a weekly follow-up routine.',
        },
        {
          kind: 'paragraph',
          text: 'Escreva resultados e não a lista de tarefas. Ensaie em voz alta as respostas sobre sua trajetória, porque escrever bem e falar sob pressão são habilidades diferentes.',
        },
      ],
    },
    {
      id: 'contrato',
      title: 'Contrato, impostos e golpes',
      symptom: 'A oferta chegou e você não sabe o que assinar.',
      blocks: [
        {
          kind: 'checklist',
          title: 'Antes de aceitar',
          items: [
            'Leia o contrato inteiro e confirme quem é o contratante.',
            'Pergunte a um contador como declarar a renda recebida do exterior e se há imposto mensal a recolher (como o carnê-leão).',
            'Não pague por vaga, treinamento ou equipamento.',
            'Não envie documentos antes de confirmar que a empresa existe.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Preciso de inglês fluente?',
      answer:
        'Depende da função. Leia o idioma pedido e o tipo de reunião. Muitas vagas exigem conversar com a equipe todos os dias.',
    },
    {
      question: 'Preciso abrir empresa?',
      answer: 'Depende do contrato oferecido. Consulte um contador antes de decidir.',
    },
    {
      question: 'Como saber se é golpe?',
      answer:
        'Pedido de pagamento, proposta imediata sem entrevista e contato só por aplicativo de mensagens são motivos para parar e verificar.',
    },
  ],
  sources: [],
  related: ['como-fazer-curriculo-ats', 'pretensao-salarial-o-que-responder'],
  queries: [
    'vagas em dólar para brasileiros',
    'vagas remotas em dolar',
    'como trabalhar no exterior sem sair do brasil',
  ],
};
