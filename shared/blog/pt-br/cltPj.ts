import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_CLT_OU_PJ: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'clt-ou-pj',
  title: 'CLT ou PJ: como comparar duas propostas pelo ano inteiro',
  description:
    'CLT ou PJ? Some 13º, férias, FGTS e benefícios, desconte impostos e contador e compare as duas propostas pelo ano inteiro, com exemplo de conta.',
  h1: 'CLT ou PJ: como comparar duas propostas',
  crumb: 'CLT ou PJ',
  eyebrow: 'Propostas',
  lead: 'Na dúvida entre CLT ou PJ, R$ 10 mil como PJ parecem muito mais que R$ 7 mil na carteira. Na conta do ano, a diferença pode sumir.',
  short: {
    text: 'Transforme a proposta CLT em valor anual: doze salários, 13º, um terço de férias, FGTS e benefícios. Depois calcule o PJ com onze meses faturados, impostos da empresa, contador e plano de saúde. Só então compare. Se a vaga PJ tem horário, chefe e exclusividade, converse com um advogado antes de assinar.',
    table: {
      caption: 'O que entra em cada proposta',
      head: ['Item', 'CLT', 'PJ'],
      rows: [
        ['13º salário', 'Sim, por lei', 'Só se você negociar'],
        ['Férias com um terço', '30 dias pagos', 'Mês parado sem receber'],
        ['FGTS', '8% depositados pela empresa', 'Não tem'],
        ['Impostos', 'Descontados na folha', 'Você paga pela sua empresa'],
        ['Seguro-desemprego', 'Pode ter, na demissão sem justa causa', 'Não tem'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Comparar vagas CLT e PJ para o seu perfil',
    href: '/signup',
    note: 'Veja o regime e a faixa salarial quando a vaga informa, com link para a fonte.',
    signedIn: true,
  },
  sections: [
    {
      id: 'conta',
      title: 'A mesma proposta, vista por ano',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O FGTS é de 8% da remuneração e quem deposita é a empresa. O 13º equivale a um salário por ano completo. As férias vêm com um terço a mais, garantido pela Constituição.',
          sourceIds: ['fgts', 'decimo', 'cf'],
        },
        {
          kind: 'example',
          title: 'Quanto o PJ precisa pagar para empatar com R$ 7.000 CLT',
          text: 'Doze salários: R$ 84.000\n13º: R$ 7.000\nUm terço de férias: R$ 2.333\nFGTS: R$ 7.467\nVale-refeição de R$ 900: R$ 10.800\nTotal no ano: R$ 111.600\nDividido por 11 meses faturados: R$ 10.145 por mês.',
          why: 'A conta é antes dos impostos dos dois lados e sem plano de saúde. Troque os valores pelos seus.',
        },
        {
          kind: 'paragraph',
          text: 'Falta somar ao lado PJ o que sai do seu bolso: imposto da empresa, contador, INSS, plano de saúde, equipamento. Peça ao contador a alíquota da sua atividade, porque ela muda bastante de um serviço para outro.',
        },
      ],
    },
    {
      id: 'risco',
      title: 'O que você ganha e o que assume',
      symptom: 'Disseram que PJ “é só burocracia”.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Como PJ, você emite nota e recebe o combinado. Se ficar doente uma semana, o contrato diz se recebe. Se o cliente encerrar o contrato, vale o prazo de aviso que estiver escrito, e ele pode ser de dez dias.',
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'Guarde o equivalente a três meses de contas antes de trocar.',
            'Continue contribuindo para o INSS, ou afastamento e aposentadoria ficam descobertos.',
            'Peça que o contrato preveja aviso de 30 dias, reajuste anual e um período de descanso.',
            'Confirme quem paga notebook, licenças e viagens.',
          ],
        },
      ],
    },
    {
      id: 'vinculo',
      title: 'Quando o PJ é emprego disfarçado',
      symptom: 'Tem ponto, chefe direto e não pode atender outro cliente.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A CLT admite contratar autônomo, com ou sem exclusividade. O que gera discussão é a rotina de empregado sem os direitos de empregado.',
          sourceIds: ['clt'],
        },
        {
          kind: 'paragraph',
          text: 'O Supremo ainda não fechou essa questão. O Tema 1389 discute quando a contratação por pessoa jurídica é válida e quem precisa provar a fraude. Em junho de 2026, as ações voltaram a andar na primeira instância e nos tribunais regionais, mas seguem suspensas no TST.',
          sourceIds: ['trt'],
        },
        {
          kind: 'paragraph',
          text: 'Quer dizer que ninguém pode garantir hoje o resultado de um processo. Se você já trabalha assim, guarde mensagens, escalas e comprovantes e fale com um advogado trabalhista ou com o sindicato.',
        },
      ],
    },
    {
      id: 'mei',
      title: 'Dá para ser PJ como MEI?',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Só se a sua atividade está na lista permitida e o faturamento cabe no limite, de R$ 81 mil em 2026. A Lei Complementar 238 sobe o teto para R$ 110 mil em 2027 e R$ 140 mil a partir de 2028. Pela própria lei, o aumento fica condicionado à consideração da renúncia de receita na lei orçamentária anual de 2027 a 2029.',
          sourceIds: ['mei', 'lc238'],
        },
        {
          kind: 'paragraph',
          text: 'Confira a lista no Portal do Empreendedor antes de contar com isso: muita função de escritório fica de fora e precisa de outro tipo de empresa.',
        },
        {
          kind: 'paragraph',
          text: 'No exemplo acima, R$ 10.145 por mês durante onze meses somam R$ 111.595. Passa do teto de 2026 e também do de 2027.',
        },
      ],
      action: {
        label: 'Responder à proposta com números',
        href: '/signup',
        note: 'Reúna a sua faixa, o regime e as condições num só lugar antes da próxima conversa.',
        signedIn: true,
      },
    },
    {
      id: 'perguntas',
      title: 'O que perguntar antes de decidir',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'O valor é bruto? Em que dia cai?',
            'Existe exclusividade ou horário fixo?',
            'Quantos dias posso parar sem perder o pagamento?',
            'Há chance de virar CLT? Quando isso foi feito com outra pessoa?',
            'Quem do time também é PJ e há quanto tempo?',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Se as respostas vierem vagas, peça a minuta do contrato antes de pedir demissão. Uma proposta séria aguenta dois dias de leitura.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'PJ precisa ganhar quanto a mais?',
      answer:
        'Não há porcentagem que sirva para todos. Depende dos benefícios que você perde e do imposto da sua atividade. Faça a conta anual.',
    },
    {
      question: 'Posso ser CLT e PJ ao mesmo tempo?',
      answer:
        'Em geral sim, se os horários não se chocam e o seu contrato não proíbe atividade concorrente. Leia as cláusulas dos dois.',
    },
    {
      question: 'PJ recebe FGTS?',
      answer: 'Não. O depósito é obrigação do empregador com empregados.',
    },
    {
      question: 'A empresa quer me demitir e recontratar como PJ. E agora?',
      answer:
        'Não assine no mesmo dia. Procure o sindicato ou um advogado, porque a troca mexe em verbas da rescisão e pode ser questionada.',
    },
  ],
  sources: [
    {
      id: 'fgts',
      title: 'Lei 8.036/1990, artigo 15: depósito de 8%',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm',
      date: '2026-12-21',
    },
    {
      id: 'decimo',
      title: 'Lei 4.090/1962: gratificação de Natal',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l4090.htm',
      date: '2026-12-21',
    },
    {
      id: 'cf',
      title: 'Constituição Federal, artigo 7º, XVII: férias com um terço',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
      date: '2026-12-21',
    },
    {
      id: 'clt',
      title: 'CLT, artigo 442-B: contratação de autônomo',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm',
      date: '2026-12-21',
    },
    {
      id: 'trt',
      title: 'STF retira suspensão de processos sobre pejotização na primeira instância e nos TRTs',
      publisher: 'TRT da 2ª Região',
      url: 'https://ww2.trt2.jus.br/noticias/noticias/noticia/stf-retira-suspensao-de-processos-sobre-pejotizacao-na-primeira-instancia-e-nos-trts',
      date: '2026-12-21',
    },
    {
      id: 'mei',
      title: 'Teto do MEI: perguntas frequentes',
      publisher: 'Ministério do Empreendedorismo',
      url: 'https://www.gov.br/memp/pt-br/teto-do-mei',
      date: '2026-12-21',
    },
    {
      id: 'lc238',
      title: 'Lei Complementar 238, de 21 de outubro de 2026',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp238.htm',
      date: '2026-12-21',
    },
  ],
  related: [
    'contraproposta-salarial',
    'pretensao-salarial-o-que-responder',
    'vagas-em-dolar-para-brasileiros',
  ],
  queries: [
    'clt ou pj',
    'pj ou clt qual compensa mais',
    'calculo clt x pj',
    'clt ou pj qual a diferença',
  ],
};
