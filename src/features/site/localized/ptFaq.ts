import type { SiteContent } from './types';

/** B874: perguntas para quem procura emprego no Brasil: sem referências russas. */
export const PT_FAQ_TOPICS: SiteContent['faq']['topics'] = [
  {
    title: 'Escolher o cargo',
    items: [
      {
        question: 'Que trabalho escolher se não sei por onde seguir?',
        answer:
          'Comece pelo que você já fez. Envie seu currículo ou descreva seu trabalho e compare os cargos que ele sustenta, em vez de olhar o mercado inteiro.',
      },
      {
        question: 'Que vagas combinam com a minha experiência?',
        answer:
          'Liste as tarefas que você resolveu e os resultados dos últimos três a cinco anos, não só os nomes dos cargos. O mesmo trabalho tem nomes diferentes em cada empresa, então busque também por tarefas.',
      },
      {
        question: 'Como sei para qual nível me candidatar?',
        answer:
          'Compare seus resultados com os requisitos de vários níveis. Se você atende à maioria, esse é o seu nível. Se atende a todos, talvez esteja mirando abaixo dele.',
      },
      {
        question: 'Por que não recebo propostas?',
        answer:
          'Confira três coisas, nesta ordem: se o currículo usa as palavras da vaga, se o nível combina e se a sua pretensão salarial está acima da faixa.',
      },
    ],
  },
  {
    title: 'Currículo',
    items: [
      {
        question: 'Como escrevo um currículo?',
        answer:
          'Diga o cargo que você quer, depois de três a cinco resultados fortes com números, a experiência em ordem inversa e as competências nas palavras das vagas. Uma ou duas páginas.',
      },
      {
        question: 'O que é um ATS e como passar por ele?',
        answer:
          'Um sistema de rastreamento de candidatos (ATS) reúne as candidaturas e transfere o currículo para campos. O que mais pesa é um layout simples de uma coluna e as palavras dos requisitos.',
      },
      {
        question: 'Coloco foto no currículo?',
        answer:
          'No Brasil, em geral não é necessário: inclua só se a vaga pedir. Nos Estados Unidos e no Reino Unido, não inclua.',
      },
      {
        question: 'Posso enviar o mesmo currículo para todo lugar?',
        answer:
          'Pode, mas terá menos respostas. Para cada vaga, leve para o topo os resultados que respondem aos requisitos.',
      },
    ],
  },
  {
    title: 'Candidaturas',
    items: [
      {
        question: 'Preciso de carta de apresentação?',
        answer:
          'Se a empresa pedir, sim. Se não, uma curta ainda ajuda: por que este cargo, um ou dois resultados que combinam e que você quer conversar.',
      },
      {
        question: 'Por que ninguém responde às minhas candidaturas?',
        answer:
          'Recrutadores leem rápido. Se a primeira tela não tem as palavras da vaga nem números, a resposta é pouco provável. Além disso, algumas vagas já foram preenchidas.',
      },
      {
        question: 'Quando faço follow-up?',
        answer: 'De cinco a sete dias úteis depois de se candidatar, em poucas linhas e direto.',
      },
    ],
  },
  {
    title: 'Entrevista e proposta',
    items: [
      {
        question: 'O que é o método STAR?',
        answer:
          'Um jeito de responder perguntas sobre situações passadas: situação, tarefa, o que você fez e o resultado, de preferência com um número.',
      },
      {
        question: 'Como responder a “fale sobre você”?',
        answer:
          'Em cerca de um minuto: o que você faz hoje, dois ou três resultados que importam para este cargo e por que está ali.',
      },
      {
        question: 'Dá para negociar uma proposta?',
        answer:
          'Normalmente sim. Apoie-se nas faixas do mercado e, se tiver, em uma segunda proposta. Bônus, data de início e dias remotos também podem entrar na conversa.',
      },
    ],
  },
  {
    title: 'Sobre o OpenQareer',
    items: [
      {
        question: 'O que o plano gratuito inclui?',
        answer:
          'O Free não tem prazo e não pede cartão: recomendações de cargos, compatibilidade para um cargo e 2 candidaturas por mês com currículo e carta adaptados.',
      },
      {
        question: 'Quem envia as candidaturas?',
        answer:
          'Você. O OpenQareer prepara o currículo e a carta, e você confere e envia. A candidatura automática está prevista para o Max e ainda não está disponível.',
      },
      {
        question: 'Minha empresa vai saber que estou procurando?',
        answer: 'Seu perfil só você vê. As empresas recebem apenas as candidaturas que você envia.',
      },
      {
        question: 'A IA inventa experiência?',
        answer:
          'Não. Currículos e cartas são feitos só com dados do seu perfil, e você edita o texto antes de enviar.',
      },
      {
        question: 'Posso ter o dinheiro de volta?',
        answer: 'Sim. Escreva para support@openqareer.com.',
      },
    ],
  },
];
