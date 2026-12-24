import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_BANCO_TALENTOS: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'banco-de-talentos',
  title: 'Banco de talentos: vale a pena se cadastrar?',
  description:
    'Banco de talentos: o que é, quando alguém volta a olhar o seu cadastro, como preencher para ser encontrado e como pedir a exclusão dos seus dados.',
  h1: 'Banco de talentos: vale a pena se cadastrar?',
  crumb: 'Banco de talentos',
  eyebrow: 'Candidatura',
  lead: '“Seu currículo ficará em nosso banco de talentos” pode ser uma porta aberta ou um jeito educado de dizer não. Quase sempre é a segunda.',
  short: {
    text: 'Cadastre-se nas dez ou quinze empresas em que você quer mesmo trabalhar e deixe as outras. O cadastro só funciona se alguém pesquisar por ele, então preencha cargo, cidade e ferramentas com as palavras da área. Continue se inscrevendo nas vagas abertas. Você pode pedir a exclusão dos dados quando quiser.',
    table: {
      caption: 'Quando o cadastro costuma render',
      head: ['Caso', 'Chance'],
      rows: [
        ['Empresa que contrata o mesmo cargo todo mês', 'Boa'],
        ['Você chegou à final e perdeu por pouco', 'Boa, se lembrar o RH'],
        ['Cargo raro na sua região', 'Média'],
        ['Empresa sem vaga na sua área', 'Baixa'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Priorizar vagas que estão abertas agora',
    href: '/signup',
    note: 'O cadastro espera, a vaga não. Veja as publicadas recentemente que combinam com o seu currículo.',
    signedIn: true,
  },
  sections: [
    {
      id: 'o-que-e',
      title: 'O que acontece com o seu cadastro',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Ele entra numa base que o recrutador consulta por filtro: cargo, cidade, formação, idioma. Se ninguém busca, ninguém vê. Em empresa grande, com milhares de cadastros, os mais recentes e completos aparecem primeiro na prática, porque são os que ainda têm telefone certo.',
        },
        {
          kind: 'paragraph',
          text: 'Rede de supermercado, hospital, call center e construtora usam bastante, porque repõem as mesmas funções o ano todo. Para um cargo de gerente que abre a cada quatro anos, o contato direto vale mais.',
        },
      ],
    },
    {
      id: 'preencher',
      title: 'Preencher para ser encontrado',
      symptom: 'Você se cadastrou em 2023 e nunca mais entrou.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Cargo pretendido com o nome mais usado, sem inventar.',
            'Cidade e até onde aceita ir.',
            'Ferramentas, registros e cursos pelo nome completo e pela sigla.',
            'Telefone e e-mail que você atende.',
            'Turnos possíveis.',
          ],
        },
        {
          kind: 'compare',
          weak: 'Cargo pretendido: qualquer área.',
          strong: 'Cargo pretendido: auxiliar de produção. Turno da noite. Curso de NR-12 em 2025.',
        },
        {
          kind: 'paragraph',
          text: 'Marque no calendário uma revisão a cada três meses. Mudar uma linha e salvar já renova a data do cadastro em muitos sistemas.',
        },
      ],
    },
    {
      id: 'lembrar',
      title: 'Lembre a empresa de que você existe',
      symptom: 'Disseram que você foi o segundo colocado.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Nesse caso, espere dois meses e escreva a quem entrevistou você. É o contato mais valioso que sai de um processo perdido.',
        },
        {
          kind: 'example',
          title: 'Mensagem depois de dois meses',
          text: 'Olá, Sílvia. Em setembro fiz as entrevistas para técnica de segurança e vocês escolheram outra pessoa. Desde então concluí o curso de espaço confinado. Abriu alguma vaga parecida para o primeiro trimestre? Continuo em Betim.',
          why: 'Traz uma novidade e uma pergunta com prazo.',
        },
      ],
      action: {
        label: 'Deixar o currículo pronto para reenviar',
        href: '/signup',
        note: 'Guarde uma versão por tipo de vaga e atualize só o que mudou.',
        signedIn: true,
      },
    },
    {
      id: 'dados',
      title: 'Seus dados: o que você pode pedir',
      blocks: [
        {
          kind: 'paragraph',
          text: 'A LGPD permite perguntar se a empresa tem dados seus, pedir acesso, corrigir o que está errado e solicitar a eliminação do que foi tratado com o seu consentimento. A lei prevê algumas exceções, como obrigação legal de guardar.',
          sourceIds: ['lgpd'],
        },
        {
          kind: 'list',
          ordered: true,
          items: [
            'Procure “privacidade” ou “encarregado” no site da empresa.',
            'Escreva: “Peço a exclusão do meu cadastro de candidato, CPF final 41”.',
            'Guarde a data do envio.',
            'Sem resposta, faça uma petição à ANPD, a autoridade que cuida do tema.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Não coloque CPF completo, foto de documento ou dados bancários em cadastro sem vaga. Se o formulário exige, pense se aquela empresa compensa.',
        },
      ],
    },
    {
      id: 'estrategia',
      title: 'Onde gastar o seu tempo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'De cada cinco horas de busca, meia hora para cadastros é mais que suficiente. O resto vai para vagas abertas, contatos e preparo. Uma pessoa que passa o domingo preenchendo quarenta formulários sente que trabalhou muito e não falou com ninguém.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Quanto tempo o currículo fica guardado?',
      answer: 'Cada empresa define. Veja o aviso de privacidade ou pergunte.',
    },
    {
      question: 'Já estou no banco. Preciso me inscrever na vaga nova?',
      answer: 'Sim. Não conte com que alguém vá buscar o seu cadastro.',
    },
    {
      question: 'Existe banco de talentos pago?',
      answer: 'Desconfie. Empresa que contrata não cobra para guardar currículo.',
    },
    {
      question: 'Banco de talentos interno é outra coisa?',
      answer:
        'É. Ali ficam os funcionários com perfil para promoção. Pergunte ao seu RH como entrar.',
    },
  ],
  sources: [
    {
      id: 'lgpd',
      title: 'Lei 13.709/2018 (LGPD), artigos 16 e 18',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm',
      date: '2026-12-21',
    },
  ],
  related: ['processo-seletivo-em-andamento', 'gupy-como-funciona', 'nao-consigo-emprego'],
  queries: ['banco de talentos', 'banco de talentos o que é', 'cadastro banco de talentos'],
};
