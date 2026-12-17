import type { LocalizedGuide } from '../../guides/localized';

export const PT_BR_PRETENSAO_SALARIAL: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  translationOf: 'salary-expectations',
  slug: 'pretensao-salarial-o-que-responder',
  title: 'Pretensão salarial: o que responder na candidatura',
  description:
    'Como definir sua faixa salarial, o que responder no formulário e na entrevista, a diferença entre CLT e PJ e frases prontas para adaptar.',
  h1: 'Pretensão salarial: o que responder sem se prejudicar',
  crumb: 'Pretensão salarial',
  eyebrow: 'Salário',
  lead: 'A pergunta assusta porque parece que um número errado elimina você. Com uma faixa preparada antes, a resposta vira uma frase curta.',
  short: {
    text: 'Pesquise o que o mercado paga para o cargo, a cidade e o nível, defina o mínimo que você aceita e responda com uma faixa. Deixe claro se o valor é bruto e se é CLT ou PJ, porque os dois não se comparam diretamente. Diga que a faixa pode ser conversada conforme o pacote.',
    table: {
      caption: 'O que responder em cada momento',
      head: ['Momento', 'Resposta', 'Cuidado'],
      rows: [
        [
          'Formulário com campo obrigatório',
          'Um valor dentro da sua faixa',
          'Não coloque zero nem um número qualquer',
        ],
        ['Primeira conversa', 'Faixa e regime (CLT ou PJ)', 'Pergunte sobre benefícios'],
        ['Fim do processo', 'Contraproposta com argumentos', 'Responda à oferta completa'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-17',
  primaryAction: {
    label: 'Ver quais vagas combinam com seu perfil',
    href: '/signup',
    note: 'O serviço compara seu currículo com vagas e mostra o que falta. Ele não promete salário nem contratação.',
    signedIn: true,
  },
  sections: [
    {
      id: 'faixa',
      title: 'Monte sua faixa antes de qualquer conversa',
      symptom: 'Você decide o número na hora, sob pressão.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Junte anúncios e pesquisas salariais para o mesmo cargo, região e nível, anotando a data de cada fonte.',
            'Calcule quanto precisa receber para aceitar a mudança.',
            'Defina três valores: o mínimo, o esperado e o bom.',
            'Anote o que entra no pacote: benefícios, bônus, formato de trabalho.',
          ],
        },
      ],
    },
    {
      id: 'clt-pj',
      title: 'CLT e PJ não são o mesmo número',
      symptom: 'Você compara propostas só pelo valor mensal.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'No regime CLT há férias, décimo terceiro e FGTS. Como PJ, impostos, contador, férias e períodos sem contrato ficam por sua conta. Antes de informar um valor PJ, faça essa conta, de preferência com um contador.',
        },
      ],
    },
    {
      id: 'frases',
      title: 'Frases para adaptar',
      symptom: 'Você sabe o valor, mas não sabe como dizer.',
      blocks: [
        {
          kind: 'example',
          title: 'Na candidatura ou na primeira conversa',
          text: 'Minha pretensão fica entre [valor] e [valor] brutos, em regime CLT. Posso ajustar conforme o pacote de benefícios e o escopo da vaga.',
          why: 'Dá um intervalo, informa o regime e deixa espaço para conversar.',
        },
        {
          kind: 'example',
          title: 'Quando quiser ouvir a faixa primeiro',
          text: 'Gostaria de entender melhor o escopo. Vocês já têm uma faixa definida para a posição?',
          why: 'Devolve a pergunta com educação. Se insistirem, informe sua faixa.',
        },
      ],
      action: {
        label: 'Preparar o currículo para a vaga',
        href: '/signup',
        note: 'O serviço adapta currículo e carta com base em fatos confirmados. Você revisa e envia.',
        signedIn: true,
      },
    },
    {
      id: 'evite',
      title: 'O que costuma atrapalhar',
      symptom: 'Você responde “a combinar” e a conversa trava.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Responder sem nenhum número quando pedem um.',
            'Citar o salário atual como se fosse o único argumento.',
            'Falar de dívidas ou necessidades pessoais.',
            'Aceitar antes de ver a proposta por escrito.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'O que colocar quando o campo é obrigatório?',
      answer:
        'Um valor realista dentro da sua faixa. Se houver espaço para observação, escreva que é negociável conforme o pacote.',
    },
    {
      question: 'Devo colocar a pretensão no currículo?',
      answer: 'Só se a vaga pedir. Sem pedido, deixe para a conversa.',
    },
    {
      question: 'E se minha faixa estiver acima da vaga?',
      answer:
        'Pergunte o que compõe o pacote e diga qual é o seu mínimo. Se não houver acordo, é melhor saber cedo.',
    },
  ],
  sources: [],
  related: ['como-fazer-curriculo-ats', 'vagas-em-dolar-para-brasileiros'],
  queries: [
    'pretensão salarial o que responder',
    'pretensão salarial exemplo',
    'pretensão salarial pj',
  ],
};
