import type { LocalizedGuide } from '../../guides/localized';

export const PT_BR_CURRICULO_ATS: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  translationOf: 'resume-for-ats',
  slug: 'como-fazer-curriculo-ats',
  title: 'Currículo ATS: como fazer e testar antes de enviar',
  description:
    'Como montar um currículo que o sistema de recrutamento consegue ler: teste em texto puro, formato simples, palavras da vaga e mitos para ignorar.',
  h1: 'Currículo ATS: como fazer e testar antes de se candidatar',
  crumb: 'Currículo ATS',
  eyebrow: 'Currículo',
  lead: 'O ATS, sistema de recrutamento, guarda e organiza as candidaturas. Seu papel é garantir que ele leia o currículo e que o recrutador encontre nele o que procura. As duas coisas podem ser testadas em casa.',
  short: {
    text: 'Copie todo o texto do arquivo para um editor simples. Se nome, datas, títulos e tópicos aparecerem na ordem certa, é provável que o sistema também leia. Depois compare suas palavras com as da vaga e use os termos da empresa quando forem verdade para você. Uma coluna, títulos comuns e texto de verdade, sem imagens.',
    table: {
      caption: 'Cinco verificações antes de enviar',
      head: ['Verificação', 'Passou', 'Se não passou'],
      rows: [
        ['Cópia em texto', 'Ordem mantida', 'Tire colunas e caixas de texto'],
        ['Contatos', 'No corpo da página', 'Tire do cabeçalho'],
        ['Títulos', 'Experiência, Formação, Competências', 'Troque títulos criativos'],
        ['Palavras da vaga', 'Termos que você domina', 'Cite onde usou cada um'],
        ['Arquivo', 'Formato pedido no anúncio', 'Exporte de novo'],
      ],
    },
  },
  publishedAt: '2026-12-17',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Verificar se o sistema lê o seu currículo',
    href: '/pt-br/tools/resume',
    note: 'Sem cadastro, o editor verifica estrutura, datas e formato para ATS e compara o currículo com a vaga.',
    signedIn: false,
  },
  sections: [
    {
      id: 'leitura',
      title: 'Teste se o texto pode ser lido',
      symptom: 'O currículo está bonito e você não sabe o que o sistema enxerga.',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Abra o arquivo exportado, selecione tudo e copie.',
            'Cole em um editor de texto simples.',
            'Confira nome, contatos, cargos e datas, na ordem.',
            'Procure palavras grudadas, símbolos estranhos e partes faltando.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Cada sistema funciona de um jeito, então o teste não garante como um deles vai ler o arquivo. Ele pega as falhas mais comuns: texto salvo como imagem, colunas misturadas e contatos que somem junto com o cabeçalho.',
        },
      ],
    },
    {
      id: 'formato',
      title: 'Formato que evita problemas',
      symptom: 'Seu modelo tem barra lateral, ícones e barras de nível.',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'Uma coluna, de cima para baixo.',
            'Títulos de seção comuns.',
            'Idiomas e competências escritos, sem ícones ou estrelinhas.',
            'Datas no mesmo padrão em todo o documento.',
          ],
        },
      ],
    },
    {
      id: 'palavras',
      title: 'Use as palavras da vaga, sem inventar',
      symptom: 'Você descreve o trabalho certo com um vocabulário só seu.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Marque as ferramentas, competências e certificações que o anúncio repete. Quando tiver experiência com elas, use os mesmos termos dentro de um resultado. Não inclua o que você não sabe explicar: a entrevista mostra.',
        },
        {
          kind: 'compare',
          weak: 'Trabalhava com dados de clientes e relatórios.',
          strong:
            'Montei relatórios semanais no Power BI a partir de consultas SQL para a equipe de vendas.',
        },
      ],
      action: {
        label: 'Comparar sua experiência com uma vaga',
        href: '/signup',
        note: 'O serviço calcula o quanto a vaga combina com o currículo e mostra o que falta.',
        signedIn: true,
      },
    },
    {
      id: 'mitos',
      title: 'Mitos que você pode ignorar',
      symptom: 'Você leu que um robô recusa quase todos os currículos.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Desconfie de porcentagens precisas divulgadas por quem vende modelos, pois raramente citam um estudo. Cada empresa configura o sistema à sua maneira. Texto branco escondido com palavras-chave também não ajuda: depois da leitura ele pode aparecer para o recrutador.',
        },
      ],
    },
  ],
  faq: [
    {
      question: 'PDF ou Word?',
      answer:
        'Siga o anúncio. Se ele não disser nada, um PDF exportado de um editor de texto, com texto selecionável, costuma ser uma boa escolha.',
    },
    {
      question: 'Preciso de um currículo para cada vaga?',
      answer:
        'Tenha uma versão completa e ajuste o título, o resumo e a ordem dos resultados nas vagas que mais importam.',
    },
    {
      question: 'A nota ATS de um site vale alguma coisa?',
      answer:
        'É a estimativa daquele site. A empresa não vê essa nota e nenhuma ferramenta externa sabe como ela configurou o próprio sistema.',
    },
  ],
  sources: [],
  related: ['pretensao-salarial-o-que-responder', 'vagas-em-dolar-para-brasileiros'],
  queries: ['currículo ats', 'currículo ats modelo', 'currículo ats grátis'],
};
