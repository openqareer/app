import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_SEGURO_DESEMPREGO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'seguro-desemprego-e-busca',
  title: 'Seguro-desemprego: quem tem direito e como usar o prazo',
  description:
    'Seguro-desemprego em 2026: quem tem direito, quantas parcelas, como calcular o valor, o prazo para pedir e um plano de busca que cabe nesse tempo.',
  h1: 'Seguro-desemprego: quem tem direito e como usar o prazo',
  crumb: 'Seguro-desemprego',
  eyebrow: 'Direitos',
  lead: 'O seguro-desemprego paga de três a cinco parcelas. Quem monta a busca na primeira semana tem mais chance de chegar à última com entrevistas marcadas.',
  short: {
    text: 'Tem direito quem foi dispensado sem justa causa e cumpriu o tempo mínimo: 12 meses de salário nos últimos 18, no primeiro pedido. O pedido pode ser feito pela internet, entre o 7º e o 120º dia depois da dispensa. Em 2026, a parcela vai de R$ 1.621,00 a R$ 2.518,65. Emprego novo com carteira suspende o benefício.',
    table: {
      caption: 'Tempo exigido em cada pedido',
      head: ['Pedido', 'Meses com salário'],
      rows: [
        ['Primeiro', '12 nos últimos 18'],
        ['Segundo', '9 nos últimos 12'],
        ['Terceiro em diante', 'Os 6 anteriores à dispensa'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Montar a busca na primeira semana',
    href: '/signup',
    note: 'Envie o currículo, escolha a função e receba vagas para acompanhar enquanto as parcelas entram.',
    signedIn: true,
  },
  sections: [
    {
      id: 'direito',
      title: 'Quem recebe e quem não recebe',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Além do tempo de salário, a lei pede que você não tenha outra renda suficiente para se manter nem benefício continuado da Previdência, com exceções como o auxílio-acidente.',
          sourceIds: ['lei'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Pediu demissão: não recebe.',
            'Fez demissão por acordo: não recebe.',
            'Justa causa: não recebe.',
            'Tem MEI aberto: o registro sozinho não prova renda, a não ser que a declaração anual mostre isso.',
          ],
        },
      ],
    },
    {
      id: 'parcelas',
      title: 'Quantas parcelas',
      symptom: 'Você quer saber até quando dá para contar com o dinheiro.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A conta usa os meses trabalhados nos 36 anteriores à dispensa.',
          sourceIds: ['mte'],
        },
        {
          kind: 'table',
          caption: 'Parcelas por meses trabalhados',
          head: ['Pedido', '3 parcelas', '4 parcelas', '5 parcelas'],
          rows: [
            ['Primeiro', 'Não há', '12 a 23', '24 ou mais'],
            ['Segundo', '9 a 11', '12 a 23', '24 ou mais'],
            ['Terceiro em diante', '6 a 11', '12 a 23', '24 ou mais'],
          ],
        },
      ],
    },
    {
      id: 'valor',
      title: 'Quanto dá por mês',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Some os três últimos salários e divida por três. Até R$ 2.222,17 de média, multiplique por 0,8. Entre esse valor e R$ 3.703,99, some R$ 1.777,74 a metade do que passar de R$ 2.222,17. Acima disso, a parcela é fixa em R$ 2.518,65. Nunca fica abaixo do salário mínimo.',
          sourceIds: ['tabela'],
        },
        {
          kind: 'example',
          title: 'Média de R$ 2.800',
          text: '2.800,00 − 2.222,17 = 577,83\nMetade: 288,92\n1.777,74 + 288,92 = R$ 2.066,66 por parcela',
          why: 'A tabela é a de 2026 e costuma mudar em janeiro. Confira a nova antes de fazer planos para 2027.',
        },
      ],
    },
    {
      id: 'pedir',
      title: 'Como pedir e em que prazo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Dá para pedir pelo portal gov.br, pelo aplicativo Carteira de Trabalho Digital ou presencialmente, com agendamento. Você precisa do CPF e do número do requerimento que a empresa entrega na dispensa. O telefone 158 tira dúvidas.',
          sourceIds: ['govbr'],
        },
        {
          kind: 'paragraph',
          text: 'Dá para pedir a partir do 7º dia. O último é o 120º, segundo a regra do Codefat. Peça logo: as parcelas saem a cada 30 dias, e a espera só empurra a primeira.',
          sourceIds: ['codefat'],
        },
      ],
    },
    {
      id: 'plano',
      title: 'Um plano que cabe em quatro parcelas',
      symptom: 'O primeiro mês passou entre documentos e descanso.',
      blocks: [
        {
          kind: 'table',
          caption: 'O que ter pronto em cada mês',
          head: ['Mês', 'Meta'],
          rows: [
            ['1', 'Currículo por função, trinta contatos avisados, dez candidaturas boas'],
            ['2', 'Primeiras entrevistas, ajuste no que não teve resposta'],
            ['3', 'Ampliar cidade, regime ou função vizinha'],
            ['4', 'Decidir sobre trabalho provisório e gastos'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'Corte despesas no primeiro mês, e não no último. A diferença entre salário e parcela costuma aparecer já na segunda fatura do cartão.',
        },
      ],
      action: {
        label: 'Medir o que está dando resposta',
        href: '/signup',
        note: 'Com as candidaturas registradas, você vê em que etapa a busca trava.',
        signedIn: true,
      },
    },
    {
      id: 'recusa',
      title: 'Vaga oferecida pelo Sine',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Quem recebe fica inscrito na intermediação de emprego. O benefício pode ser cancelado se você recusar uma vaga condizente com a sua qualificação e com o salário anterior. Se a oferta não combina, explique o motivo por escrito.',
          sourceIds: ['mte'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'O que revisar quando ninguém responde',
              href: '/pt-br/blog/nao-consigo-emprego',
            },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Posso fazer bico recebendo o seguro?',
      answer:
        'Renda própria suficiente tira o direito. Trabalhar sem registro para esconder isso pode levar à devolução do dinheiro. Tire a dúvida no 158.',
    },
    {
      question: 'Arrumei emprego depois de duas parcelas. E as outras?',
      answer:
        'O pagamento é suspenso. Se você perder o emprego novo, consulte se ainda pode retomar o que faltava.',
    },
    {
      question: 'Fui aprendiz ou temporário. Tenho direito?',
      answer:
        'Depende de como o contrato terminou. O fim no prazo combinado, em regra, não dá direito.',
    },
    {
      question: 'Meu pedido foi negado. O que faço?',
      answer:
        'Veja o motivo no aplicativo e entre com recurso por lá, com os documentos que faltaram.',
    },
  ],
  sources: [
    {
      id: 'lei',
      title: 'Lei 7.998/1990, artigos 3º, 7º e 8º',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l7998.htm',
      date: '2026-12-21',
    },
    {
      id: 'mte',
      title: 'Seguro-Desemprego Formal',
      publisher: 'Ministério do Trabalho e Emprego',
      url: 'https://www.gov.br/trabalho-e-emprego/pt-br/servicos/trabalhador/seguro-desemprego/seguro-desemprego-formal',
      date: '2026-12-21',
    },
    {
      id: 'tabela',
      title: 'Confira os novos valores do Seguro-Desemprego para 2026',
      publisher: 'Agência Gov',
      url: 'https://agenciagov.ebc.com.br/noticias/202601/mte-reajusta-valores-do-beneficio-seguro-desemprego',
      date: '2026-12-21',
    },
    {
      id: 'govbr',
      title: 'Solicitar o seguro-desemprego',
      publisher: 'gov.br',
      url: 'https://www.gov.br/pt-br/servicos/solicitar-o-seguro-desemprego',
      date: '2026-12-21',
    },
    {
      id: 'codefat',
      title: 'Resolução Codefat 957/2022',
      publisher: 'Portal do FAT',
      url: 'https://portalfat.mte.gov.br/wp-content/uploads/2022/09/Resolucao-no-957-de-21-de-setembro-de-2022.pdf',
      date: '2026-12-21',
    },
  ],
  related: ['aviso-previo', 'nao-consigo-emprego', 'demissao-por-acordo'],
  queries: [
    'seguro desemprego quem tem direito',
    'seguro desemprego como funciona',
    'seguro desemprego valor',
    'seguro desemprego quantas parcelas',
  ],
};
