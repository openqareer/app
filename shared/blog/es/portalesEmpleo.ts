import type { LocalizedGuide } from '../../guides/localized';

/** ES. Mercado: España. Fuentes comprobadas el 24/12/2026. */
export const ES_JOB_BOARDS: LocalizedGuide = {
  language: 'es',
  kind: 'blog',
  slug: 'portales-de-empleo-en-espana',
  title: 'Portales de empleo en España: cuál te conviene según tu perfil',
  description:
    'InfoJobs, Indeed, LinkedIn, Infoempleo y portales de tecnología, hostelería y Europa: qué ofrece cada uno y cómo combinarlos sin duplicar trabajo.',
  h1: 'Portales de empleo en España y para quién es cada uno',
  crumb: 'Portales de empleo',
  eyebrow: 'Buscar trabajo',
  lead: 'No hace falta estar en diez portales. Con uno generalista, uno de tu sector y una forma de no liarte con las ofertas repetidas tienes una búsqueda ordenada.',
  short: {
    text: 'Para casi cualquier puesto, empieza por InfoJobs. En tecnología suma Tecnoempleo, Manfred o Joppy; en hostelería, reparto o tienda, Job Today. Si miras otros países europeos, usa EURES.',
    table: {
      caption: 'Por dónde empezar',
      head: ['Tu perfil', 'Portal'],
      rows: [
        ['Generalista', 'InfoJobs, Indeed, Infoempleo'],
        ['Por contactos', 'LinkedIn'],
        ['Informática y teleco', 'Tecnoempleo'],
        ['Desarrollo', 'Manfred, Joppy'],
        ['Hostelería y tienda', 'Job Today'],
        ['Europa', 'EURES'],
      ],
    },
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
  primaryAction: {
    label: 'Ver ofertas para tu puesto',
    href: '/signup',
    note: 'OpenQareer selecciona ofertas para tu puesto objetivo, une las repetidas y compara tu currículum con ellas.',
    signedIn: true,
  },
  sections: [
    {
      id: 'generalistas',
      title: 'Generalista: InfoJobs',
      blocks: [
        {
          kind: 'paragraph',
          text: 'InfoJobs se presenta como el portal de ofertas de empleo líder en España. Además del buscador tiene apartados de salarios, formación, empleo público y empresas. Es el punto de partida razonable para administración, comercio, industria o atención al cliente.',
          sourceIds: ['infojobs'],
        },
        {
          kind: 'paragraph',
          text: 'Qué significa cada estado de tu candidatura lo explicamos en una guía aparte. También tienes guías para LinkedIn y para las ofertas del SEPE.',
        },
        {
          kind: 'links',
          items: [
            { label: 'Estados de InfoJobs', href: '/es/blog/infojobs-como-funciona' },
            { label: 'Buscar trabajo en LinkedIn', href: '/es/blog/buscar-trabajo-en-linkedin' },
            { label: 'Ofertas del SEPE', href: '/es/blog/sepe-ofertas-de-empleo' },
          ],
        },
      ],
    },
    {
      id: 'mas-generalistas',
      title: 'Indeed, LinkedIn e Infoempleo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Indeed es una aplicación gratuita cuya búsqueda incluye ofertas publicadas en otros sitios. Permite subir o crear el CV, hacer seguimiento de las solicitudes y recibir un aviso cuando una empresa lee la tuya.',
          sourceIds: ['indeed'],
        },
        {
          kind: 'paragraph',
          text: 'En LinkedIn buscas ofertas con filtros, recibes recomendaciones de tus contactos y envías tu CV o tu perfil profesional.',
          sourceIds: ['linkedin'],
        },
        {
          kind: 'paragraph',
          text: 'Infoempleo reúne ofertas de trabajo, prácticas, primer empleo y empleo en el extranjero. En su app entras con tu registro de infoempleo.com y en «Mis candidaturas» puedes ver si la empresa ha visto tu CV o si has sido seleccionado o descartado.',
          sourceIds: ['infoempleo'],
        },
      ],
    },
    {
      id: 'tecnologia',
      title: 'Tecnología: Tecnoempleo, Manfred, Joppy y Wellfound',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tecnoempleo está dedicado a informática y telecomunicaciones. Para candidatos, sus servicios son gratuitos, permite guardar hasta 5 currículums distintos y tiene un apartado de empleo 100 % remoto.',
          sourceIds: ['tecnoempleo'],
        },
        {
          kind: 'paragraph',
          text: 'Manfred anuncia para desarrolladores ofertas en remoto y con salarios públicos. Saber la horquilla salarial antes de escribir ahorra entrevistas que no encajan.',
          sourceIds: ['manfred'],
        },
        {
          kind: 'paragraph',
          text: 'Joppy conecta perfiles técnicos con empresas y enseña las ofertas que su sistema considera compatibles contigo; la web está en inglés. Wellfound, también en inglés, está orientado a carreras en startups.',
          sourceIds: ['joppy', 'wellfound'],
        },
      ],
    },
    {
      id: 'servicios',
      title: 'Hostelería, reparto y tienda: Job Today',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Job Today agrupa ofertas por categorías como camareros, limpieza, repartidores y cajeros, y permite chatear con la empresa desde la app. Para puestos que se cubren en pocos días, esa rapidez cuenta.',
          sourceIds: ['jobtoday'],
        },
      ],
    },
    {
      id: 'europa',
      title: 'Fuera de España: EURES',
      blocks: [
        {
          kind: 'paragraph',
          text: 'EURES es el portal europeo de movilidad laboral, gestionado por la Autoridad Laboral Europea. Su portada indica 2,93 millones de ofertas en Europa, y el portal ofrece consejeros a los que puedes consultar e información sobre cómo es vivir y trabajar en cada país.',
          sourceIds: ['eures'],
        },
        {
          kind: 'paragraph',
          text: 'Si te inscribes en una oferta de otro país, revisa qué idioma y qué formato de currículum pide cada oferta.',
        },
      ],
    },
    {
      id: 'openqareer',
      title: 'Qué añade OpenQareer',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Los portales especializados conocen mejor su sector. OpenQareer sirve para otra cosa: su catálogo reúne más de 2 millones de ofertas de páginas de empleo de empresas, fuentes abiertas y otros orígenes, y junta las repetidas en una ficha con la fuente y la fecha en que se detectó.',
          sourceIds: ['openqareer'],
        },
        {
          kind: 'list',
          ordered: false,
          items: [
            'En las ofertas que selecciona para tu puesto objetivo, compara tu currículum y muestra lo que falta.',
            'La IA prepara currículum, carta y respuestas solo con datos de tu experiencia.',
            'Tú revisas, haces un clic y la app para Mac o Windows envía la candidatura.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'El plan Free cuesta 0 $: un puesto, 2 currículums adaptados con carta y 3 conversaciones con el asesor de IA al mes. Standard cuesta 19 $ al mes, Pro 39 $ y Max 79 $.',
          sourceIds: ['openqareer'],
        },
        {
          kind: 'links',
          items: [
            { label: 'Planes y precios', href: '/es/tariffs' },
            {
              label: 'Herramientas de IA para buscar trabajo',
              href: '/es/blog/herramientas-ia-para-buscar-trabajo',
            },
          ],
        },
      ],
    },
    {
      id: 'combinar',
      title: 'Cómo combinarlos',
      blocks: [
        {
          kind: 'list',
          ordered: true,
          items: [
            'Elige un generalista y, como mucho, dos especializados.',
            'Crea una alerta por puesto y revísalas a una hora fija.',
            'Si una oferta aparece en varios sitios, inscríbete una sola vez, mejor en la web de la empresa.',
            'Anota fecha, fuente y versión del currículum de cada candidatura.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: '¿Qué portal de empleo uso primero en España?',
      answer:
        'InfoJobs si tu perfil es general. Si trabajas en informática o teleco, suma Tecnoempleo desde el primer día.',
    },
    {
      question: '¿Dónde veo el salario antes de inscribirme?',
      answer:
        'Manfred publica el salario en sus ofertas para desarrolladores. En otros portales depende de lo que indique cada empresa.',
    },
    {
      question: '¿Puedo buscar trabajo en otro país europeo?',
      answer:
        'Sí, con EURES. Tiene ofertas de toda Europa y consejeros que orientan sobre empleo y movilidad.',
    },
    {
      question: '¿En cuántos portales conviene registrarse?',
      answer:
        'En los que puedas revisar cada semana. Dos o tres bien cuidados dan menos trabajo que diez perfiles sin actualizar.',
    },
  ],
  sources: [
    {
      id: 'indeed',
      title: 'Indeed: Búsqueda de empleo',
      publisher: 'App Store, Indeed',
      url: 'https://apps.apple.com/es/app/indeed-b%C3%BAsqueda-de-empleo/id309735670',
      date: '2026-12-24',
    },
    {
      id: 'linkedin',
      title: 'LinkedIn: Red Profesional',
      publisher: 'App Store, LinkedIn',
      url: 'https://apps.apple.com/es/app/linkedin-red-profesional/id288429040',
      date: '2026-12-24',
    },
    {
      id: 'infoempleo',
      title: 'Infoempleo -Trabajo y empleo',
      publisher: 'App Store, Infoempleo',
      url: 'https://apps.apple.com/es/app/infoempleo-trabajo-y-empleo/id1164103200',
      date: '2026-12-24',
    },
    {
      id: 'infojobs',
      title: 'InfoJobs: bolsa de trabajo y ofertas de empleo',
      publisher: 'InfoJobs',
      url: 'https://www.infojobs.net/',
      date: '2026-12-24',
    },
    {
      id: 'tecnoempleo',
      title: 'Tecnoempleo: portal de empleo en informática y telecomunicaciones',
      publisher: 'Tecnoempleo',
      url: 'https://www.tecnoempleo.com/',
      date: '2026-12-24',
    },
    {
      id: 'manfred',
      title: 'Ofertas de empleo',
      publisher: 'Manfred',
      url: 'https://www.getmanfred.com/ofertas-empleo',
      date: '2026-12-24',
    },
    {
      id: 'joppy',
      title: 'Joppy: match between techies and tech jobs',
      publisher: 'Joppy',
      url: 'https://www.joppy.me/',
      date: '2026-12-24',
    },
    {
      id: 'wellfound',
      title: 'Wellfound: Startup Careers',
      publisher: 'Wellfound',
      url: 'https://wellfound.com/',
      date: '2026-12-24',
    },
    {
      id: 'jobtoday',
      title: 'Ofertas en España',
      publisher: 'Job Today',
      url: 'https://jobtoday.com/es',
      date: '2026-12-24',
    },
    {
      id: 'eures',
      title: 'El portal EURES de la movilidad profesional',
      publisher: 'Autoridad Laboral Europea',
      url: 'https://eures.europa.eu/index_es',
      date: '2026-12-24',
    },
    {
      id: 'openqareer',
      title: 'Planes de OpenQareer',
      publisher: 'OpenQareer',
      url: 'https://openqareer.com/es/tariffs',
      date: '2026-12-24',
    },
  ],
  related: [
    'herramientas-ia-para-buscar-trabajo',
    'infojobs-como-funciona',
    'sepe-ofertas-de-empleo',
  ],
  queries: ['portales de empleo', 'portales de empleo en españa', 'paginas para buscar trabajo'],
};
