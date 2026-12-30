import type { LocalizedGuide } from '../localized';

export const PT_BR_GUIDE_CURRICULO: LocalizedGuide = {
  language: 'pt-br',
  kind: 'guides',
  slug: 'como-fazer-um-curriculo',
  title: 'Como fazer um currículo: estrutura, resultados e revisão',
  description:
    'Como fazer um currículo que se lê rápido: ordem das seções, resumo, resultados no lugar de tarefas, adaptação à vaga e conferência antes do envio.',
  h1: 'Como fazer um currículo: estrutura, resultados e adaptação',
  crumb: 'Como fazer um currículo',
  eyebrow: 'Currículo',
  lead: 'Um bom currículo responde logo a uma pergunta: o que você sabe fazer por esta vaga. Veja como organizar, o que escrever em cada emprego e como ajustar ao anúncio.',
  short: {
    text: 'Coloque no topo o cargo desejado, o contato e um resumo de três linhas. Depois venha com a experiência, da mais recente para a mais antiga, contando resultados e não só tarefas. Inclua competências, idiomas e formação. Antes de enviar, use as palavras da vaga que descrevem de fato o seu trabalho.',
  },
  publishedAt: '2026-12-30',
  updatedAt: '2026-12-30',
  primaryAction: {
    label: 'Preparar seu currículo',
    href: '/pt-br/tools/resume',
    note: 'Sem cadastro, o editor confere estrutura, datas e formato para ATS e compara o currículo com a vaga.',
    signedIn: false,
  },
  sections: [
    {
      id: 'estrutura',
      title: 'As seções na ordem certa',
      symptom: 'Está tudo escrito, mas o principal ficou no fim.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Título: o cargo que você quer, como aparece nas vagas.',
            'Contato: telefone, e-mail, cidade e perfil profissional.',
            'Resumo: sua área, seu escopo e o que procura.',
            'Experiência: cargo, empresa, datas e de três a cinco resultados.',
            'Competências e idiomas, com o nível por extenso.',
            'Formação e certificações úteis para a vaga.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'No começo da carreira, uma página costuma bastar. Com trajetória longa, duas páginas se leem bem se a primeira disser o essencial. Foto, CPF e estado civil podem ficar de fora.',
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Currículo do primeiro emprego',
              href: '/pt-br/blog/curriculo-primeiro-emprego',
            },
            { label: 'Currículo em inglês', href: '/pt-br/blog/curriculo-em-ingles' },
          ],
        },
      ],
    },
    {
      id: 'resultados',
      title: 'Troque tarefas por resultados',
      symptom: 'Suas linhas começam com “responsável por” ou “auxílio em”.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Uma boa linha junta a ação, o alcance e o que mudou. Sem um número seguro, descreva a escala: a equipe, as unidades, a frequência ou o tipo de cliente.',
        },
        {
          kind: 'compare',
          weak: 'Responsável pelo estoque.',
          strong:
            'Reorganizei os endereços do estoque e a contagem semanal para que os erros aparecessem antes da expedição.',
        },
        {
          kind: 'paragraph',
          text: 'Escreva apenas o que você consegue explicar na entrevista. Cada linha pode virar pergunta.',
        },
      ],
      action: {
        label: 'Dar forma aos seus resultados',
        href: '/signup',
        note: 'Você parte da experiência já confirmada e revisa o texto antes de usar.',
        signedIn: true,
      },
    },
    {
      id: 'adaptar',
      title: 'Ajuste o currículo à vaga',
      symptom: 'O mesmo arquivo vai para todo lugar.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Marque no anúncio as atividades, ferramentas e certificações pedidas.',
            'Use esses termos onde eles descrevem o seu trabalho.',
            'Suba os resultados mais próximos da vaga.',
            'Ajuste o título e o resumo.',
          ],
        },
      ],
      action: {
        label: 'Comparar o currículo com uma vaga',
        href: '/pt-br/tools/resume',
        note: 'Você vê o que a vaga pede e o que ainda não aparece no currículo.',
        signedIn: false,
      },
    },
    {
      id: 'revisao',
      title: 'Conferência antes de enviar',
      blocks: [
        {
          kind: 'checklist',
          title: 'Antes de anexar o arquivo',
          items: [
            'Uma coluna só e títulos de seção comuns.',
            'Datas no mesmo formato.',
            'Texto que dá para selecionar e copiar.',
            'Nome do arquivo com seu nome e o cargo.',
            'Outra pessoa já leu.',
          ],
        },
        {
          kind: 'links',
          items: [
            { label: 'Testar o currículo para ATS', href: '/pt-br/blog/como-fazer-curriculo-ats' },
            { label: 'Como funciona a Gupy', href: '/pt-br/blog/gupy-como-funciona' },
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'Currículo precisa de objetivo?',
      answer: 'O cargo no título e um resumo curto cumprem esse papel com mais clareza.',
    },
    {
      question: 'Coloco pretensão salarial?',
      answer: 'Só quando a vaga pedir. Se pedir, informe uma faixa e diga se é CLT ou PJ.',
    },
    {
      question: 'PDF ou Word?',
      answer: 'O formato pedido no anúncio. Sem indicação, um PDF com texto selecionável.',
    },
    {
      question: 'Quanta experiência antiga incluir?',
      answer:
        'Detalhe os cargos recentes e próximos do que você quer e resuma os demais em uma linha.',
    },
  ],
  sources: [],
  related: ['como-fazer-curriculo-ats', 'curriculo-primeiro-emprego', 'carta-de-apresentacao'],
  queries: ['como fazer um currículo', 'modelo de currículo', 'curriculum vitae'],
};
