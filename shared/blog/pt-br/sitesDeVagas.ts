import type { LocalizedGuide } from '../../guides/localized';

/** PT-BR. Mercado: Brasil. Fontes conferidas em 24/12/2026. */
export const PT_BR_JOB_BOARDS: LocalizedGuide = {
  language: 'pt-br',
  kind: 'blog',
  slug: 'sites-de-vagas-no-brasil',
  title: 'Sites de vagas no Brasil: qual usar em cada perfil',
  description:
    'Catho, Infojobs, Indeed, Vagas.com, LinkedIn, Gupy, Sine e sites de estágio, tecnologia e trabalho remoto: para quem cada um serve.',
  h1: 'Sites de vagas: qual usar em cada perfil',
  crumb: 'Sites de vagas',
  eyebrow: 'Comparação',
  lead: 'Cadastrar-se em dez sites dá trabalho e é difícil de acompanhar. Dois ou três que combinam com o seu momento, abertos toda semana, rendem mais.',
  short: {
    text: 'Escolha um site geral, um do seu perfil e acompanhe também as páginas de carreira das empresas que interessam. As sugestões abaixo variam conforme o momento: primeiro emprego, área técnica, trabalho remoto ou vaga perto de casa.',
    table: {
      caption: 'Por onde começar',
      head: ['Seu caso', 'Veja'],
      rows: [
        ['Várias áreas', 'Catho, Infojobs, Indeed, Vagas.com'],
        ['Contatos', 'LinkedIn'],
        ['Empresas que usam Gupy', 'Portal Gupy'],
        ['Vaga no município', 'Sine'],
        ['Estágio, aprendiz, trainee', 'Nube, 99jobs'],
        ['Tecnologia', 'APInfo, Revelo'],
        ['Só trabalho remoto', 'Remotar'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Reunir vagas de várias fontes num só lugar',
    href: '/signup',
    note: 'As repetidas viram um só cartão, com a fonte e a data.',
    signedIn: true,
  },
  sections: [
    {
      id: 'gerais',
      title: 'Sites para várias áreas',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O Portal Gupy reúne vagas das empresas que usam a Gupy para contratar. Faz sentido para quem mira empresas que recrutam por esse sistema.',
          sourceIds: ['gupy'],
        },
        {
          kind: 'paragraph',
          text: 'O Empregos.com.br anuncia mais de 260 mil vagas, com cadastro de currículo e candidatura gratuitos. Há alerta de vagas por e-mail e contato de recrutadores por WhatsApp. As categorias vão de vendas e administração a logística, serviços gerais e saúde.',
          sourceIds: ['empregos'],
        },
        {
          kind: 'paragraph',
          text: 'A Catho permite criar o currículo online, inclusive com ajuda de IA, e enviá-lo sem pagar. A busca filtra por local, salário e tipo de contrato, e dá para conversar com recrutadores pelo app.',
          sourceIds: ['catho'],
        },
        {
          kind: 'paragraph',
          text: 'O Infojobs mostra salários, benefícios e avaliações de funcionários sobre as empresas, sugere vagas com inteligência artificial e permite acompanhar as novidades das candidaturas. O app é gratuito.',
          sourceIds: ['infojobs'],
        },
        {
          kind: 'paragraph',
          text: 'O Indeed é um app gratuito cuja busca inclui vagas anunciadas em outros sites. Você carrega ou cria o currículo, acompanha as candidaturas e é avisado quando a empresa lê a sua.',
          sourceIds: ['indeed'],
        },
        {
          kind: 'paragraph',
          text: 'A Vagas.com informa divulgar mais de 10.000 vagas por mês, reunir mais de 2.000 empresas e não ter conta Premium. Há filtros para home office, estágio, trainee e vagas para pessoas com deficiência.',
          sourceIds: ['vagascom'],
        },
        {
          kind: 'paragraph',
          text: 'No LinkedIn, o perfil funciona como um currículo online: você filtra vagas, cria alertas e se candidata com o perfil ou com o currículo.',
          sourceIds: ['linkedin'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'LinkedIn para conseguir emprego',
              href: '/pt-br/blog/linkedin-para-conseguir-emprego',
            },
            { label: 'Gupy: como funciona a candidatura', href: '/pt-br/blog/gupy-como-funciona' },
          ],
        },
      ],
    },
    {
      id: 'sine',
      title: 'Sine: o serviço público de emprego',
      symptom: 'Você quer uma vaga na sua cidade e atendimento presencial.',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O Sistema Nacional de Emprego é gratuito e atende pela internet, pelo Portal Emprega Brasil, ou nos postos. Você registra formação e experiência e consulta vagas do seu município que combinam com o seu perfil. Também há aplicativo para se candidatar.',
          sourceIds: ['sine'],
        },
      ],
    },
    {
      id: 'inicio',
      title: 'Começo de carreira: Nube e 99jobs',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O Nube é voltado a vagas para estagiários, aprendizes, trainees e recém-formados, e publica notícias e dicas de carreira.',
          sourceIds: ['nube'],
        },
        {
          kind: 'paragraph',
          text: 'O 99jobs mostra programas de estágio e de trainee de empresas e afirma que não cobra taxa de quem se candidata.',
          sourceIds: ['99jobs'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Currículo do primeiro emprego: modelo',
              href: '/pt-br/blog/curriculo-primeiro-emprego',
            },
          ],
        },
      ],
    },
    {
      id: 'ti-remoto',
      title: 'Tecnologia e trabalho remoto',
      blocks: [
        {
          kind: 'paragraph',
          text: 'O APInfo é um ponto de encontro de profissionais de informática, no ar desde 1997. O currículo fica cadastrado de graça por tempo ilimitado, e o site oferece pesquisa salarial e uma planilha para comparar CLT e PJ.',
          sourceIds: ['apinfo'],
        },
        {
          kind: 'paragraph',
          text: 'O Remotar trata só de vagas 100% remotas, em áreas como marketing, design, produto e tecnologia.',
          sourceIds: ['remotar'],
        },
        {
          kind: 'paragraph',
          text: 'A Revelo liga engenheiros da América Latina a empresas de tecnologia e IA dos Estados Unidos. O site, em inglês, informa cadastro gratuito, vagas em tempo integral de até US$ 95.000 por ano e trabalhos por projeto, com a Revelo cuidando do contrato e do pagamento.',
          sourceIds: ['revelo'],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Vagas em dólar para brasileiros',
              href: '/pt-br/blog/vagas-em-dolar-para-brasileiros',
            },
            { label: 'Vagas home office: onde buscar', href: '/pt-br/blog/vagas-home-office' },
          ],
        },
      ],
    },
    {
      id: 'rotina',
      title: 'Como usar sem se perder',
      blocks: [
        {
          kind: 'checklist',
          title: 'Uma rotina de uma semana',
          items: [
            'Escolha um site geral e um do seu perfil.',
            'Salve a busca ou ative o alerta por e-mail.',
            'Anote cada candidatura com data e fonte.',
            'Confira a vaga na página de carreiras da empresa.',
            'Recuse qualquer cobrança para participar de um processo.',
          ],
        },
        {
          kind: 'links',
          items: [
            {
              label: 'Golpe da vaga de emprego: sinais',
              href: '/pt-br/blog/golpe-vaga-de-emprego',
            },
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
          text: 'Nos sites acima ficam os seus cadastros e as vagas publicadas em cada um, e alguns têm um foco que um catálogo geral não substitui, como o atendimento presencial do Sine ou as vagas de estágio do Nube. O OpenQareer acrescenta um catálogo de mais de 2 milhões de vagas de sistemas de carreira de empresas, fontes abertas e outras origens, com as repetidas num só cartão.',
        },
        {
          kind: 'paragraph',
          text: 'Nas vagas que recomenda para o seu cargo, ele compara com o currículo e mostra o que falta. A IA prepara currículo, carta e respostas só com fatos da sua experiência; você revisa, clica uma vez e o app para Mac ou Windows envia. Sem esse clique, nada é enviado.',
        },
        {
          kind: 'paragraph',
          text: 'O plano Free custa US$ 0 e inclui análise de compatibilidade para 1 cargo, 2 currículos com carta por mês e 3 conversas por mês com o coach de IA. Os planos pagos custam US$ 19, US$ 39 e US$ 79 por mês.',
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
      question: 'Qual site de vagas é gratuito?',
      answer:
        'O Sine é gratuito para o cidadão, o Empregos.com.br anuncia candidatura sem custo, o APInfo cadastra o currículo de graça e o 99jobs não cobra taxa de quem se candidata.',
    },
    {
      question: 'Preciso me cadastrar em todos?',
      answer:
        'Não. Um cadastro completo e atualizado em dois ou três sites é mais fácil de manter do que dez pela metade.',
    },
    {
      question: 'Onde achar vagas remotas?',
      answer:
        'No Remotar, que só lista trabalho 100% remoto. Quem é de engenharia e fala inglês pode olhar também a Revelo.',
    },
  ],
  sources: [
    {
      id: 'catho',
      title: 'Vagas de Emprego e Jobs: Catho',
      publisher: 'App Store, Catho',
      url: 'https://apps.apple.com/br/app/vagas-de-emprego-e-jobs-catho/id549669768',
      date: '2026-12-24',
    },
    {
      id: 'infojobs',
      title: 'Infojobs - Vagas de emprego',
      publisher: 'App Store, Infobras',
      url: 'https://apps.apple.com/br/app/infojobs-vagas-de-emprego/id981457216',
      date: '2026-12-24',
    },
    {
      id: 'indeed',
      title: 'Indeed Pesquisa de Empregos',
      publisher: 'App Store, Indeed',
      url: 'https://apps.apple.com/br/app/indeed-pesquisa-de-empregos/id309735670',
      date: '2026-12-24',
    },
    {
      id: 'vagascom',
      title: 'Vagas de Emprego - Vagas.com',
      publisher: 'App Store, Vagas',
      url: 'https://apps.apple.com/br/app/vagas-de-emprego-vagas-com/id1230639345',
      date: '2026-12-24',
    },
    {
      id: 'linkedin',
      title: 'LinkedIn: Empregos e Carreira',
      publisher: 'App Store, LinkedIn',
      url: 'https://apps.apple.com/br/app/linkedin-empregos-e-carreira/id288429040',
      date: '2026-12-24',
    },
    {
      id: 'gupy',
      title: 'Portal Gupy: vagas de emprego',
      publisher: 'Gupy',
      url: 'https://portal.gupy.io/',
      date: '2026-12-24',
    },
    {
      id: 'empregos',
      title: 'Site de empregos e vagas de trabalho',
      publisher: 'Empregos.com.br',
      url: 'https://www.empregos.com.br/',
      date: '2026-12-24',
    },
    {
      id: 'sine',
      title: 'Buscar emprego no Sistema Nacional de Emprego (Sine)',
      publisher: 'Gov.br, Ministério do Trabalho e Emprego',
      url: 'https://www.gov.br/pt-br/servicos/buscar-emprego-no-sistema-nacional-de-emprego-sine',
      date: '2026-12-24',
    },
    {
      id: 'nube',
      title: 'Vagas de estágio e aprendizagem',
      publisher: 'Nube',
      url: 'https://www.nube.com.br/',
      date: '2026-12-24',
    },
    {
      id: '99jobs',
      title: 'Bem-vindo à comunidade 99jobs.com',
      publisher: '99jobs',
      url: 'https://99jobs.com/',
      date: '2026-12-24',
    },
    {
      id: 'apinfo',
      title: 'APInfo: o ponto de encontro dos profissionais de informática',
      publisher: 'APInfo',
      url: 'https://www.apinfo.com/apinfo/',
      date: '2026-12-24',
    },
    {
      id: 'remotar',
      title: 'Vagas de trabalho 100% remoto',
      publisher: 'Remotar',
      url: 'https://remotar.com.br/',
      date: '2026-12-24',
    },
    {
      id: 'revelo',
      title: 'Remote U.S. tech jobs for Latin American engineers',
      publisher: 'Revelo',
      url: 'https://www.revelo.com/work',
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
  related: [
    'ferramentas-de-ia-para-procurar-emprego',
    'vagas-home-office',
    'linkedin-para-conseguir-emprego',
  ],
  queries: [
    'sites de vagas de emprego',
    'melhores sites para procurar emprego',
    'onde procurar vagas no brasil',
    'sites de vagas remotas',
  ],
};
