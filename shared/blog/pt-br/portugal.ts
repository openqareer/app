import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: brasileiros que procuram trabalho em Portugal. As regras são portuguesas. Fontes conferidas em 21/12/2026. */
export const PT_BR_PORTUGAL: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'trabalhar-em-portugal',
  title: 'Emprego em Portugal estando no Brasil: o que resolver antes',
  description:
    'Como conseguir emprego em Portugal estando no Brasil: que visto existe hoje, o que a empresa precisa fazer, onde buscar vaga e o que mudar no currículo.',
  h1: 'Emprego em Portugal estando no Brasil',
  crumb: 'Trabalhar em Portugal',
  eyebrow: 'Trabalho no exterior',
  lead: 'Sobre emprego em Portugal, muito conteúdo na internet ainda explica um visto que acabou em outubro de 2025. Antes de comprar passagem, veja qual caminho continua aberto.',
  short: {
    text: 'Hoje o caminho mais comum é ter uma empresa que contrate você antes da viagem e pedir o visto de residência para trabalho. O antigo visto de procura de trabalho acabou. O novo, só para trabalho qualificado, ainda aguardava regulamentação em dezembro de 2026. Se você tem cidadania europeia, não precisa de visto.',
    table: {
      caption: 'Qual é a sua situação',
      head: ['Situação', 'Caminho'],
      rows: [
        ['Cidadania portuguesa ou de outro país da UE', 'Pode procurar no local'],
        ['Contrato ou promessa de contrato', 'Visto de residência para trabalho'],
        ['Função altamente qualificada', 'Perguntar pelo visto próprio'],
        ['Sem proposta', 'Buscar a vaga a partir do Brasil'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Procurar vagas no exterior com link para a fonte',
    href: '/signup',
    note: 'Cada anúncio leva à página original, onde dá para ver se a empresa aceita candidatos de outro país.',
    signedIn: true,
  },
  sections: [
    {
      id: 'visto',
      title: 'O que mudou nos vistos',
      symptom: 'Seu primo foi em 2023 “para procurar” e deu certo.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pela Lei 61/2025, de Portugal, os consulados deixaram de receber pedidos do visto de procura de trabalho em 23 de outubro de 2025. A lei criou outro, para trabalho qualificado, que só pode ser pedido depois da regulamentação.',
          sourceIds: ['mne'],
        },
        {
          kind: 'paragraph',
          text: 'Para trabalho com contrato, a Embaixada em Brasília mudou o procedimento em 31 de julho de 2026. O pedido passou a começar pela empresa portuguesa ou pelo advogado dela, por e-mail à seção consular. A Embaixada avisa que não considera pedidos enviados por intermediários nem pelo próprio trabalhador.',
          sourceIds: ['embaixada'],
        },
        {
          kind: 'paragraph',
          text: 'Isso é uma boa notícia contra golpe: quem vende “visto de trabalho garantido” não pode abrir esse processo por você.',
        },
        {
          kind: 'paragraph',
          text: 'Se você mora na área de outro consulado, confirme lá se o procedimento é igual. Entrar como turista e tentar regularizar depois deixou de ser opção: Portugal encerrou essa via para novos pedidos em junho de 2024.',
          sourceIds: ['aima'],
        },
      ],
    },
    {
      id: 'empresa',
      title: 'A pergunta que decide tudo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Faça na primeira conversa: “A empresa já contratou alguém do Brasil e conhece o pedido de visto?”. Se a pessoa hesita, explique em uma frase o que precisa e veja se há interesse. Muitas empresas desistem por causa da papelada, e é melhor saber cedo.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Setores com mais abertura: tecnologia, saúde, construção, hotelaria.',
            'Empresas grandes e as que têm escritório nos dois países.',
            'Contratos com data de início dois ou três meses à frente.',
          ],
        },
      ],
    },
    {
      id: 'onde',
      title: 'Onde buscar vagas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O IEFP, serviço público de emprego de Portugal, publica ofertas no portal IEFP Online. O EURES reúne vagas de toda a União Europeia. Complete com LinkedIn e com a página das empresas.',
          sourceIds: ['iefp'],
        },
      ],
      action: {
        label: 'Preparar uma versão para Portugal',
        href: '/signup',
        note: 'O texto parte da sua experiência confirmada e você ajusta os termos ao português de lá.',
        signedIn: true,
      },
    },
    {
      id: 'curriculo',
      title: 'O que mudar no currículo',
      symptom: 'Você escreveu “registro em carteira” e “celular”.',
      blocks: [
        {
          kind: 'table',
          caption: 'Palavras que mudam',
          head: ['No Brasil', 'Em Portugal'],
          rows: [
            ['Celular', 'Telemóvel'],
            ['Time', 'Equipa'],
            ['Gerente de projetos', 'Gestor de projetos'],
            ['Estágio obrigatório', 'Estágio curricular'],
            ['Aluguel', 'Arrendamento'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Diga logo no topo onde você está e a sua situação: “Resido em Belo Horizonte. Preciso de visto de trabalho. Disponível para mudança em 90 dias”. Esconder isso só adia a recusa.',
        },
        {
          kind: 'paragraph',
          text: 'Se a profissão é regulamentada, como enfermagem, engenharia ou direito, pesquise antes o reconhecimento do diploma e a ordem profissional. Pode levar meses.',
        },
      ],
    },
    {
      id: 'conta',
      title: 'Faça a conta antes de aceitar',
      blocks: [
        {
          kind: 'example',
          title: 'O orçamento de um cozinheiro que recebeu proposta em Braga',
          text: 'Salário líquido: 980 €.\nQuarto: 380 €.\nComida: 220 €.\nTransporte e telemóvel: 60 €.\nSobram 320 €.\nChegada: dois meses de quarto adiantados e roupa de frio, 1.100 €.',
          why: 'Valores de exemplo. Peça à empresa o salário líquido e procure o preço real dos quartos na cidade da vaga.',
        },
        {
          kind: 'paragraph',
          text: 'Pergunte se o alojamento está incluído e por quanto tempo. Morar no emprego facilita o começo e complica a saída.',
        },
      ],
    },
    {
      id: 'golpes',
      title: 'Sinais de cilada',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Pedem dinheiro para “reservar a vaga” ou “dar entrada no visto”.',
            'O contrato não tem NIF da empresa nem morada.',
            'Oferecem ida como turista com trabalho já combinado.',
            'Só falam por mensagem e têm pressa.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Preciso falar com sotaque de lá?',
      answer: 'Não. Fale devagar no começo e aprenda os termos do seu ofício.',
    },
    {
      question: 'Dá para ir como estudante e trabalhar?',
      answer:
        'Existe visto de estudo, com regras próprias sobre trabalho. Consulte o consulado antes de se matricular só por isso.',
    },
    {
      question: 'Quanto tempo leva o visto?',
      answer:
        'O prazo indicado pela Embaixada para o visto de residência é de até 60 dias, e pode passar disso. Não peça demissão antes da resposta.',
    },
    {
      question: 'Portugal ainda dá facilidades a brasileiros?',
      answer:
        'Cidadãos da CPLP têm regras próprias em alguns documentos. A lista está no site do consulado e muda, então confira na semana do pedido.',
    },
  ],
  sources: [
    {
      id: 'mne',
      title: 'Alteração do regime respeitante aos pedidos de visto para procura de trabalho',
      publisher: 'Ministério dos Negócios Estrangeiros, Portugal',
      url: 'https://portaldiplomatico.mne.gov.pt/comunicacao-e-media/comunciados-de-imprensa/alteracao-do-regime-respeitante-aos-pedidos-de-visto-para-procura-de-trabalho',
      date: '2026-12-21',
    },
    {
      id: 'embaixada',
      title: 'Vistos de trabalho: informação',
      publisher: 'Embaixada de Portugal em Brasília',
      url: 'https://brasilia.embaixadaportugal.mne.gov.pt/pt/a-embaixada/noticias/vistos-de-trabalho-informa%C3%A7%C3%A3o',
      date: '2026-12-21',
    },
    {
      id: 'aima',
      title: 'Trabalhar: autorizações de residência',
      publisher: 'AIMA, Portugal',
      url: 'https://aima.gov.pt/pt/trabalhar',
      date: '2026-12-21',
    },
    {
      id: 'iefp',
      title: 'IEFP Online: ofertas de emprego',
      publisher: 'IEFP, Portugal',
      url: 'https://iefponline.iefp.pt/IEFP/pesquisas/search.do?cat=ofertaEmprego',
      date: '2026-12-21',
    },
  ],
  related: ['curriculo-em-ingles', 'golpe-vaga-de-emprego', 'vagas-em-dolar-para-brasileiros'],
  queries: [
    'como conseguir emprego em portugal estando no brasil',
    'trabalhar em portugal',
    'visto de trabalho portugal',
    'melhores sites de emprego em portugal',
  ],
};
