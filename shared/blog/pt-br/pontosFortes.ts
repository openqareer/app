import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 21/12/2026. */
export const PT_BR_PONTOS_FORTES: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'pontos-fortes-e-fracos',
  title: 'Pontos fortes e fracos: responda com fatos do trabalho',
  description:
    'Pontos fortes e fracos na entrevista: como escolher os seus, exemplos por profissão, defeitos que dá para falar e respostas que soam falsas.',
  h1: 'Pontos fortes e fracos: responda com fatos do trabalho',
  crumb: 'Pontos fortes e fracos',
  eyebrow: 'Entrevista',
  lead: 'Na pergunta sobre pontos fortes e fracos, o recrutador já ouviu “sou perfeccionista” centenas de vezes. Um defeito pequeno e verdadeiro chama mais atenção.',
  short: {
    text: 'Escolha dois pontos fortes que a vaga pede e tenha um fato para cada um. Para o fraco, conte algo real que não atrapalhe a função, o problema que causou e o que você faz hoje para controlar. Dê a resposta toda em menos de dois minutos.',
    table: {
      caption: 'Exemplos por profissão',
      head: ['Profissão', 'Forte com fato', 'Fraco possível'],
      rows: [
        ['Cozinheira', 'Fecho 120 pratos no almoço com três pessoas', 'Demoro a delegar o tempero'],
        [
          'Motorista',
          'Quatro anos sem multa na rota do interior',
          'Preencho relatório no fim, não na hora',
        ],
        [
          'Analista de dados',
          'Meu painel virou o relatório da diretoria',
          'Explico com detalhe demais',
        ],
        ['Recepcionista', 'Reconheço o paciente pelo nome', 'Fico tensa com ligação em inglês'],
      ],
    },
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Achar seus pontos fortes no que você já fez',
    href: '/signup',
    note: 'O perfil junta tarefas e resultados que você confirmou e aponta quais a vaga procura.',
    signedIn: true,
  },
  sections: [
    {
      id: 'forte',
      title: 'O forte vem do anúncio',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Sublinhe três exigências da vaga. Em quais você tem um caso? Esses são os pontos fortes daquela entrevista. Em outra vaga, serão outros.',
        },
        {
          kind: 'compare',
          weak: 'Sou comunicativa e trabalho bem em equipe.',
          strong:
            'Quando troca o turno, eu passo o quadro em três minutos, paciente por paciente. As colegas pediram para virar padrão do andar.',
        },
        {
          kind: 'paragraph',
          text: 'Se não consegue lembrar de um fato, pergunte a um ex-colega: “O que você pedia para mim e não para os outros?”.',
        },
      ],
    },
    {
      id: 'fraco',
      title: 'O fraco em três partes',
      symptom: 'Você não quer se queimar e acaba dizendo “trabalho demais”.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: ['O que é, em uma frase.', 'Uma vez em que atrapalhou.', 'O que você faz agora.'],
        },
        {
          kind: 'example',
          title: 'Uma resposta completa',
          text: 'Eu demoro para pedir ajuda. No ano passado fiquei dois dias preso numa integração que o Rafael resolveu em vinte minutos. Agora uso uma regra: travou por uma hora, eu pergunto no canal do time.',
          why: 'Tem data, consequência e um hábito que qualquer um pode conferir com o antigo chefe.',
        },
        {
          kind: 'paragraph',
          text: 'Escolha algo que não esteja no centro da vaga. Contador que confessa falta de atenção com número não passa daquela pergunta. Já “falo pouco em reunião grande” é aceitável para ele.',
        },
      ],
    },
    {
      id: 'falsas',
      title: 'Respostas que soam falsas',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Qualidade disfarçada: perfeccionista, dedicado demais, ansioso por resultado.',
            'Defeito resolvido por completo: “era desorganizado, hoje sou o mais organizado”.',
            'Confissão grave: atraso, briga, falta de paciência com cliente.',
            'Piada para fugir da pergunta.',
          ],
        },
      ],
      action: {
        label: 'Ensaiar até a resposta ficar curta',
        href: '/signup',
        note: 'A simulação de entrevista faz parte da assinatura e ajuda a perceber onde você se alonga.',
        signedIn: true,
      },
    },
    {
      id: 'variacoes',
      title: 'A mesma pergunta com outra roupa',
      symptom: '“O que seu último chefe diria de você?”',
      blocks: [
        {
          kind: 'paragraph',
          text: '“O que você quer melhorar?”, “Que retorno já recebeu?”, “Três qualidades e três defeitos”. A base é a mesma. Para a do chefe, use algo que ele disse de verdade, porque ele pode ser consultado.',
        },
        {
          kind: 'paragraph',
          text: 'Se pedirem três de cada, dê dois fortes com fato, um fraco com o controle e pare. A lista completa vira ladainha.',
        },
      ],
    },
    {
      id: 'saude',
      title: 'O que não é ponto fraco',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Doença, gravidez, filho pequeno e idade não são defeitos e não entram na resposta. A legislação brasileira proíbe usar deficiência, idade, situação familiar e outros motivos para barrar uma contratação.',
          sourceIds: ['lei9029'],
        },
        {
          kind: 'links',
          items: [{ label: 'Como abrir a entrevista', href: '/pt-br/blog/fale-sobre-voce' }],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Posso repetir o mesmo ponto fraco em várias entrevistas?',
      answer: 'Pode, se é verdade e não atrapalha aquela função.',
    },
    {
      question: 'E se perguntarem algo que eu não sei fazer?',
      answer:
        'Diga que não sabe, quanto conhece do assunto e quanto tempo levou para aprender algo parecido.',
    },
    {
      question: 'Ansiedade é uma boa resposta?',
      answer: 'Dita assim, é vaga. “Eu interrompia o cliente” é concreto e tem solução.',
    },
    {
      question: 'Coloco pontos fortes no currículo?',
      answer: 'Coloque os resultados. O leitor tira a conclusão sozinho.',
    },
  ],
  sources: [
    {
      id: 'lei9029',
      title: 'Lei 9.029/1995, artigo 1º: motivos vedados',
      publisher: 'Planalto',
      url: 'https://www.planalto.gov.br/ccivil_03/leis/l9029.htm',
      date: '2026-12-21',
    },
  ],
  related: ['perguntas-entrevista-de-emprego', 'fale-sobre-voce', 'teste-de-perfil-comportamental'],
  queries: [
    'pontos fortes e fracos entrevista',
    'pontos fortes e fracos entrevista de emprego exemplos',
    'defeitos para falar na entrevista',
  ],
};
