import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 24/12/2026. */
export const PT_BR_AI_JOB_SEARCH_TOOLS: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'ferramentas-de-ia-para-procurar-emprego',
  title: 'IA para procurar emprego: ferramentas e quanto custam',
  description:
    'IA para procurar emprego no Brasil: assistentes como ChatGPT e Gemini, editores de currículo e apps de candidatura, com o que cada um faz e quanto custa.',
  h1: 'Ferramentas de IA para procurar emprego',
  crumb: 'Ferramentas de IA',
  eyebrow: 'Comparação',
  lead: 'Há três tipos de ferramenta: o assistente que conversa, o editor de currículo e o serviço que acompanha a candidatura. Escolha pelo ponto em que a sua busca trava.',
  short: {
    text: 'Para reescrever textos, um assistente como ChatGPT, Gemini ou Claude já ajuda, e os três têm plano gratuito. Para montar o arquivo, use um editor de currículo; para preencher formulários, um app de candidatura.',
    table: {
      caption: 'Qual ferramenta para qual tarefa',
      head: ['Você precisa', 'Veja'],
      rows: [
        ['Reescrever e revisar textos', 'ChatGPT, Gemini, Claude'],
        ['Montar o currículo em PDF', 'Rezi, Enhancv, Kickresume'],
        ['Preencher formulários', 'Simplify, Jobright'],
        ['Comparar vaga e currículo', 'OpenQareer'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver vagas recomendadas para o seu cargo',
    href: '/signup',
    note: 'Você vê o que a vaga pede e o que ainda não aparece no currículo.',
    signedIn: true,
  },
  sections: [
    {
      id: 'assistentes',
      title: 'Assistentes de conversa: ChatGPT, Gemini e Claude',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Servem para encurtar parágrafos, revisar o português, traduzir para o inglês e ensaiar respostas de entrevista. Eles trabalham com o que você cola na conversa, então comece pelos seus fatos: cargos, datas, tarefas e números.',
        },
        {
          kind: 'table',
          caption: 'Planos para uso individual',
          head: ['Assistente', 'Sem pagar', 'Pago'],
          rows: [
            ['ChatGPT', 'Plano Free', 'Go, Plus e Pro'],
            ['Gemini', 'R$ 0 com conta Google', 'Desde R$ 24,99/mês'],
            ['Claude', 'Plano Free', 'Pro: US$ 20/mês'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'No plano gratuito do ChatGPT, as conversas de texto são ilimitadas, com proteção contra abuso, e o número de mensagens com envio de arquivo é limitado. Isso pesa se você costuma anexar o currículo.',
          sourceIds: ['chatgpt'],
        },
        {
          kind: 'paragraph',
          text: 'No Brasil, o Gemini mostra o preço em reais: Google AI Plus a R$ 24,99 por mês e Google AI Pro a R$ 96,99. Os planos pagos incluem mais limite de uso e armazenamento na nuvem.',
          sourceIds: ['gemini'],
        },
        {
          kind: 'paragraph',
          text: 'O Claude tem plano gratuito com limite de uso a cada 5 horas e por semana. O Pro custa US$ 20 no pagamento mensal, ou o equivalente a US$ 17 por mês com US$ 200 pagos de uma vez no ano.',
          sourceIds: ['claude'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Currículo com IA: prompt pronto e o que não colar',
              href: '/pt-br/blog/curriculo-com-ia',
            },
          ],
        },
      ],
    },
    {
      id: 'editores',
      title: 'Editores de currículo com IA',
      symptom: 'O texto está pronto, mas o arquivo sai desconfigurado.',
      blocks: [
        {
          kind: 'table',
          caption: 'Gratuito e pago, segundo cada site',
          head: ['Editor', 'Sem pagar', 'Pago'],
          rows: [
            ['Rezi', 'Criar e baixar', 'US$ 29/mês'],
            ['Enhancv', 'Grátis por 7 dias', 'R$ 68,99/mês'],
            ['Kickresume', 'Currículo para ATS', 'US$ 24/mês'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'O Rezi permite criar, editar, salvar e baixar o currículo de graça, sem marca d’água e sem cartão. O Pro custa US$ 29 por mês, e há um plano vitalício de US$ 149, pago uma vez.',
          sourceIds: ['rezi'],
        },
        {
          kind: 'paragraph',
          text: 'O Enhancv tem página em português e preço em reais. O plano gratuito vale por 7 dias e não pede cartão; o pacote mensal custa R$ 68,99, o trimestral R$ 149 e o semestral R$ 249, que equivale a R$ 41,50 por mês.',
          sourceIds: ['enhancv'],
        },
        {
          kind: 'paragraph',
          text: 'O Kickresume, também em português, deixa criar um currículo compatível com ATS sem pagar e cobra pelo Premium US$ 24 no plano mensal; no anual são US$ 96 de uma vez, o equivalente a US$ 8 por mês.',
          sourceIds: ['kickresume'],
        },
      ],
      action: {
        label: 'Verificar se o sistema lê o seu currículo',
        href: '/pt-br/tools/resume',
        note: 'Editor de currículo com verificação ATS.',
        signedIn: false,
      },
    },
    {
      id: 'candidatura',
      title: 'Apps que ajudam a se candidatar',
      symptom: 'Você digita a mesma experiência em cada formulário.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O Simplify Copilot preenche formulários em Workday, Greenhouse, Lever e outros sites de carreira com os dados do seu perfil; você revisa e envia no navegador. O Simplify também oferece o Autopilot, que se candidata às vagas que você escolher.',
          sourceIds: ['copilot', 'simplify'],
        },
        {
          kind: 'paragraph',
          text: 'O Jobright junta busca de vagas compatíveis, currículo ajustado para cada uma, preenchimento automático e contatos.',
          sourceIds: ['jobright'],
        },
        {
          kind: 'paragraph',
          text: 'Os dois têm site em inglês e fazem mais sentido para quem se candidata em sistemas de carreira de empresas internacionais.',
        },
      ],
    },
    {
      id: 'outro-lado',
      title: 'A IA do outro lado: a triagem da Gupy',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Em muitos processos, a empresa também usa IA. A Gupy explica que os agentes dela analisam só os campos Habilidades e Experiência, comparam com os requisitos e ordenam a lista. A decisão fica com a empresa. Vale preencher esses campos com cuidado, qualquer que seja a ferramenta que escreveu o rascunho.',
          sourceIds: ['gupy'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Gupy: como funciona a candidatura', href: '/pt-br/blog/gupy-como-funciona' },
          ],
        },
      ],
    },
    {
      id: 'fortes',
      title: 'Onde as outras ferramentas são mais fortes',
      blocks: [
        {
          kind: 'list',
          ordered: false,
          items: [
            'ChatGPT, Gemini e Claude aceitam qualquer pedido, do e-mail de agradecimento ao estudo de um assunto técnico.',
            'Editores especializados atendem melhor quem quer escolher entre modelos visuais de currículo.',
            'Simplify e Jobright preenchem formulários no navegador, o que poupa digitação em sites de empresas.',
          ],
        },
      ],
    },
    {
      id: 'openqareer',
      title: 'O que o OpenQareer acrescenta',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O OpenQareer reúne mais de 2 milhões de vagas de sistemas de carreira de empresas, fontes abertas e outras origens. As vagas repetidas viram um só cartão, com a fonte e a data em que a vaga foi vista. Nas vagas que recomenda para o seu cargo, ele compara com o currículo e mostra o que falta.',
        },
        {
          kind: 'paragraph',
          text: 'A IA prepara o currículo ajustado, a carta e as respostas do formulário só com fatos da sua experiência. Você revisa e clica uma vez, e o app para Mac ou Windows envia a candidatura. Sem esse clique, nada é enviado. Há ainda editor com verificação ATS, caminhos até pessoas de dentro da empresa e treino de entrevista com o método STAR.',
        },
        {
          kind: 'table',
          caption: 'Planos do OpenQareer, por mês',
          head: ['Plano', 'Preço', 'Inclui'],
          rows: [
            ['Free', 'US$ 0', '1 cargo, 2 currículos e cartas'],
            ['Standard', 'US$ 19', '3 cargos, 30 currículos'],
            ['Pro', 'US$ 39', 'Todos os cargos, 150 currículos'],
            ['Max', 'US$ 79', 'Currículos sem limite'],
          ],
        },
        {
          kind: 'paragraph',
          text: 'O Free inclui também 3 conversas por mês com o coach de IA. No Max, currículos, cartas e treinos de entrevista não têm limite.',
          sourceIds: ['planos'],
        },
      ],
      action: {
        label: 'Ver os planos',
        href: '/pt-br/tariffs',
        note: 'Dá para começar pelo plano gratuito.',
        signedIn: false,
      },
    },
  ],
  faq: [
    {
      question: 'Dá para procurar emprego com IA sem pagar?',
      answer:
        'Sim. ChatGPT, Gemini e Claude têm plano gratuito, o Rezi deixa baixar o currículo sem pagar e o OpenQareer tem o plano Free. Cada um limita o uso de um jeito.',
    },
    {
      question: 'A IA se candidata sozinha?',
      answer:
        'Algumas ferramentas oferecem isso, como o Autopilot do Simplify. No OpenQareer, você revisa o material e a candidatura só sai depois do seu clique.',
    },
    {
      question: 'Posso enviar o texto que a IA escreveu?',
      answer:
        'Revise antes. Apague o que você não saberia explicar numa entrevista e confira números, datas e nomes de ferramentas.',
    },
  ],
  sources: [
    {
      id: 'chatgpt',
      title: 'Planos e preços do ChatGPT',
      publisher: 'OpenAI',
      url: 'https://chatgpt.com/pt-BR/pricing/',
      date: '2026-12-24',
    },
    {
      id: 'gemini',
      title: 'Planos com IA do Google',
      publisher: 'Google',
      url: 'https://gemini.google/br/subscriptions/?hl=pt-BR',
      date: '2026-12-24',
    },
    {
      id: 'claude',
      title: 'Plans and pricing',
      publisher: 'Anthropic',
      url: 'https://claude.com/pricing',
      date: '2026-12-24',
    },
    {
      id: 'rezi',
      title: 'Rezi Pricing',
      publisher: 'Rezi',
      url: 'https://www.rezi.ai/pricing',
      date: '2026-12-24',
    },
    {
      id: 'enhancv',
      title: 'Criador de currículos: preços',
      publisher: 'Enhancv',
      url: 'https://enhancv.com/pt-br/precos/',
      date: '2026-12-24',
    },
    {
      id: 'kickresume',
      title: 'Preços',
      publisher: 'Kickresume',
      url: 'https://www.kickresume.com/pt/preco/',
      date: '2026-12-24',
    },
    {
      id: 'copilot',
      title: 'Autofill Job Applications with Simplify Copilot',
      publisher: 'Simplify',
      url: 'https://simplify.jobs/copilot',
      date: '2026-12-24',
    },
    {
      id: 'simplify',
      title: 'Your AI Agent for the Job Search',
      publisher: 'Simplify',
      url: 'https://simplify.jobs/',
      date: '2026-12-24',
    },
    {
      id: 'jobright',
      title: 'Your AI Job Search Copilot',
      publisher: 'Jobright',
      url: 'https://jobright.ai/',
      date: '2026-12-24',
    },
    {
      id: 'gupy',
      title: 'Como passar pelos agentes de IA da Gupy: guia completo',
      publisher: 'Gupy',
      url: 'https://www.gupy.io/blog-do-emprego/como-passar-pela-ia-da-gupy',
      date: '2026-12-24',
    },
    {
      id: 'planos',
      title: 'Planos do OpenQareer',
      publisher: 'OpenQareer',
      url: 'https://openqareer.com/pt-br/tariffs',
      date: '2026-12-24',
    },
  ],
  related: ['sites-de-vagas-no-brasil', 'curriculo-com-ia', 'como-fazer-curriculo-ats'],
  queries: [
    'ia para procurar emprego',
    'inteligencia artificial para buscar vagas',
    'ferramentas de ia para curriculo',
    'ia que ajuda a conseguir emprego',
  ],
};
