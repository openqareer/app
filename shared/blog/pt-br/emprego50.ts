import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_EMPREGO_50: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'emprego-depois-dos-50',
  title: 'Emprego depois dos 50: onde buscar e como se apresentar',
  description:
    'Emprego depois dos 50 anos: onde as chances são maiores, o que cortar do currículo, como responder às dúvidas sobre idade e o que a lei brasileira proíbe.',
  h1: 'Emprego depois dos 50: onde buscar e como se apresentar',
  crumb: 'Emprego aos 50',
  eyebrow: 'Experiência',
  lead: 'Na busca de emprego depois dos 50, o preconceito existe, e fingir que não existe não ajuda. O que ajuda é escolher onde ele pesa menos e chegar por gente que já viu você trabalhar.',
  short: {
    text: 'Comece pelos antigos colegas, clientes e fornecedores, um por um. Mire em empresas menores e funções em que errar custa caro. No currículo, detalhe os últimos quinze anos e resuma o resto em duas linhas. A lei proíbe negar emprego pela idade. Na entrevista, responda à dúvida com fatos recentes.',
    table: {
      caption: 'Onde a experiência pesa mais',
      head: ['Lugar', 'Por quê'],
      rows: [
        ['Empresa pequena que cresceu', 'Precisa de quem já montou o processo'],
        ['Manutenção, segurança, qualidade', 'Erro sai caro'],
        ['Venda técnica', 'O cliente confia em quem conhece o produto'],
        ['Substituição e projeto', 'Querem alguém pronto em dias'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Encontrar vagas em que sua experiência conta',
    href: '/signup',
    note: 'A análise compara tarefas e resultados com o que cada anúncio pede.',
    signedIn: true,
  },
  sections: [
    {
      id: 'gente',
      title: 'Trinta nomes antes do primeiro site',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Pegue os contatos do celular e escreva o nome de trinta pessoas que trabalharam com você e gostaram. Mande mensagem para cinco por semana, um texto diferente para cada uma.',
        },
        {
          kind: 'example',
          title: 'Mensagem para um antigo cliente',
          text: 'Seu Antônio, tudo certo? Aqui é o Valdir, que fazia a manutenção das câmaras frias aí até 2019. Saí da Frigotec em outubro e estou procurando trabalho em refrigeração industrial na região de Campinas. O senhor sabe de alguma empresa que esteja sem técnico? Se for mais fácil, eu ligo.',
          why: 'Lembra o serviço, diz a área e a região e faz um pedido que dá para responder na hora.',
        },
      ],
    },
    {
      id: 'curriculo',
      title: 'O currículo de quem tem trinta anos de estrada',
      symptom: 'O seu tem quatro páginas e começa em 1991.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Últimos quinze anos com detalhe. O resto em uma linha: “Antes: caldeiraria em duas metalúrgicas”.',
            'Sem data de nascimento e sem ano de formatura.',
            'Um curso ou sistema recente, se for verdade.',
            'E-mail com o seu nome, sem “família” nem ano.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Mais de 30 anos de vasta experiência no ramo industrial.',
          strong:
            'Técnico em refrigeração. Nos últimos oito anos, manutenção preventiva de 60 câmaras frias, com queda de paradas de cinco para uma por trimestre.',
        },
      ],
      action: {
        label: 'Resumir uma carreira longa',
        href: '/signup',
        note: 'Você escolhe o que fica detalhado e o que vira uma linha.',
        signedIn: true,
      },
    },
    {
      id: 'duvidas',
      title: 'As dúvidas que ninguém fala em voz alta',
      symptom: '“Você não acha que é qualificado demais?”',
      blocks: [
        {
          kind: 'table',
          caption: 'O que perguntam e o que querem saber',
          head: ['Pergunta', 'Um caminho de resposta'],
          rows: [
            [
              'Qualificado demais?',
              'Quero voltar para a operação. Já gerenciei e sei do que sinto falta',
            ],
            [
              'Aceita um chefe mais novo?',
              'Meu último coordenador tinha 34. Eu cuidava da câmara e ele, do cliente',
            ],
            ['Usa sistema?', 'Lancei ordem de serviço no tablet nos últimos três anos'],
            ['Até quando pretende trabalhar?', 'Procuro um lugar para os próximos anos'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Responda e conte um fato. Não faça piada com a própria idade: ela coloca o assunto na mesa.',
        },
      ],
    },
    {
      id: 'lei',
      title: 'O que a lei diz',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A Lei 9.029 proíbe usar a idade para barrar a contratação. A CLT proíbe anúncio de vaga com referência à idade, salvo quando a natureza da função exige. Para quem tem 60 anos ou mais, o Estatuto da Pessoa Idosa também veda fixar limite máximo de idade, salvo quando a natureza do cargo exigir.',
          sourceIds: ['lei9029', 'clt', 'idosa'],
        },
        {
          kind: 'paragraph',
          text: 'Provar é difícil, porque a recusa raramente vem com o motivo. Se o anúncio diz “até 40 anos”, guarde o print e denuncie ao Ministério Público do Trabalho.',
        },
      ],
    },
    {
      id: 'estudo',
      title: 'Curso que vale o tempo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Escolha pelo que as vagas repetem. Em 2025, o Senai abriu 40 cursos online gratuitos para maiores de 50 anos e pessoas com deficiência. Consulte se há nova oferta antes de pagar por algo parecido.',
          sourceIds: ['senai'],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Existem vagas só para 50+?',
      answer:
        'Algumas empresas têm programas para esse público. Eles são poucos, então use como um canal a mais.',
    },
    {
      question: 'Devo pintar o cabelo para a entrevista?',
      answer: 'Só se você já pinta e gosta. Roupa em ordem e um caso recente fazem mais efeito.',
    },
    {
      question: 'Vale virar MEI?',
      answer:
        'Para consertos, aulas e serviços por conta própria, sim. Se um único cliente manda no seu horário, leia antes sobre CLT e PJ.',
    },
    {
      question: 'Quem é aposentado pode ter carteira assinada?',
      answer:
        'Em geral, sim. Na aposentadoria por incapacidade ou na especial há restrições: confirme com o INSS.',
    },
  ],
  sources: [
    {
      id: 'lei9029',
      title: 'Lei 9.029/1995, artigo 1º',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l9029.htm',
      date: '2026-12-21',
    },
    {
      id: 'clt',
      title: 'CLT, artigo 373-A: anúncios de emprego',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
    {
      id: 'idosa',
      title: 'Estatuto da Pessoa Idosa, artigo 27',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/2003/l10.741.htm',
      date: '2026-12-21',
    },
    {
      id: 'senai',
      title: 'Senai oferece 40 cursos gratuitos para pessoas com deficiência e maiores de 50 anos',
      publisher: 'Agência de Notícias da Indústria',
      url: 'https://noticias.portaldaindustria.com.br/noticias/educacao/senai-oferece-40-cursos-gratuitos-para-pessoas-com-deficiencia-e-profissionais-com-mais-de-50-anos/',
      date: '2026-12-21',
    },
  ],
  related: ['transicao-de-carreira-aos-40', 'clt-ou-pj', 'linkedin-para-conseguir-emprego'],
  queries: [
    'emprego depois dos 50',
    'como conseguir emprego depois dos 50 anos',
    'vagas de emprego depois dos 50 anos',
    'onde encontrar emprego depois dos 50 anos',
  ],
};
